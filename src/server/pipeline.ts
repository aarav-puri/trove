import "server-only";
import { and, eq } from "drizzle-orm";
import { withUser } from "@/db";
import { collections, websites } from "@/db/schema/app";
import { domainOf, extractWebsite, normalizeUrl, parseUserUrl } from "./extract";
import { captureScreenshot, screenshotsEnabled } from "./screenshot";

export class SaveError extends Error {}

/** Insert a website row immediately (so it shows up right away), then fill in its details in the background. */
export async function createWebsite(
  userId: string,
  input: { url: string; title?: string | null; description?: string | null; notes?: string | null; collectionId?: string | null },
) {
  let parsed: URL;
  try {
    parsed = parseUserUrl(input.url);
  } catch {
    throw new SaveError("That doesn't look like a website address.");
  }
  if (!["http:", "https:"].includes(parsed.protocol)) throw new SaveError("Only http and https links can be saved.");
  const url = parsed.toString();
  const normalizedUrl = normalizeUrl(url);

  return withUser(userId, async (tx) => {
    const [existing] = await tx
      .select({ id: websites.id })
      .from(websites)
      .where(and(eq(websites.userId, userId), eq(websites.normalizedUrl, normalizedUrl)));
    if (existing) return { id: existing.id, duplicate: true };

    if (input.collectionId) {
      const [c] = await tx.select({ id: collections.id }).from(collections).where(and(eq(collections.id, input.collectionId), eq(collections.userId, userId)));
      if (!c) throw new SaveError("That collection doesn't exist.");
    }

    const locked: string[] = [];
    if (input.title?.trim()) locked.push("title");
    if (input.description?.trim()) locked.push("description");

    const [row] = await tx
      .insert(websites)
      .values({
        userId,
        url,
        normalizedUrl,
        domain: domainOf(url),
        title: input.title?.trim() || domainOf(url),
        description: input.description?.trim() || null,
        notes: input.notes?.trim() || null,
        collectionId: input.collectionId || null,
        lockedFields: locked,
      })
      .returning({ id: websites.id });
    return { id: row.id, duplicate: false };
  });
}

const inFlight = new Set<string>();

/** Read the page's title, description, favicon and preview image, and take a screenshot. */
export async function processWebsite(userId: string, id: string) {
  if (inFlight.has(id)) return;
  inFlight.add(id);
  try {
    const row = await withUser(userId, async (tx) => {
      const [w] = await tx
        .update(websites)
        .set({ status: "pending", statusMessage: null, updatedAt: new Date() })
        .where(and(eq(websites.id, id), eq(websites.userId, userId)))
        .returning({ url: websites.url, lockedFields: websites.lockedFields });
      return w;
    });
    if (!row) return;

    const ex = await extractWebsite(row.url);
    let screenshotPath: string | null = null;
    if (screenshotsEnabled()) {
      screenshotPath = await captureScreenshot(ex.finalUrl || row.url, `${id}-${Date.now().toString(36)}`).catch((err) => {
        console.warn("[screenshot]", row.url, (err as Error).message);
        return null;
      });
    }

    const locked = new Set(row.lockedFields);
    // A blocked page can still have a screenshot; only call it failed when nothing could be read at all.
    const failed = ex.status === "failed" && !screenshotPath;
    await withUser(userId, (tx) =>
      tx
        .update(websites)
        .set({
          ...(locked.has("title") || !ex.title ? {} : { title: ex.title }),
          ...(locked.has("description") || !ex.description ? {} : { description: ex.description }),
          ...(ex.faviconUrl ? { faviconUrl: ex.faviconUrl } : {}),
          ...(ex.ogImageUrl ? { ogImageUrl: ex.ogImageUrl } : {}),
          ...(screenshotPath ? { screenshotPath } : {}),
          status: failed ? "failed" : "complete",
          statusMessage: failed ? ex.error : null,
          updatedAt: new Date(),
        })
        .where(and(eq(websites.id, id), eq(websites.userId, userId))),
    );
  } catch (err) {
    console.error("[pipeline]", err);
    await withUser(userId, (tx) =>
      tx.update(websites).set({ status: "failed", statusMessage: "Something went wrong while reading this page." }).where(eq(websites.id, id)),
    ).catch(() => {});
  } finally {
    inFlight.delete(id);
  }
}
