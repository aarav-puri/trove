import "server-only";
import { and, eq } from "drizzle-orm";
import { withUser } from "@/db";
import { collections, preferences, websites } from "@/db/schema/app";
import { normalizeUrl, domainOf } from "./extract";
import data from "./demo-data.json";

const DAY = 86_400_000;

/**
 * Give a new account a sample library so the app isn't empty on first open.
 * Every sample row is flagged is_demo, labelled in the UI, and removable in one click.
 */
export async function seedDemoLibrary(userId: string) {
  await withUser(userId, async (tx) => {
    await tx.insert(preferences).values({ userId }).onConflictDoNothing();
    const colIds = new Map<string, string>();
    for (const [i, c] of data.collections.entries()) {
      const [row] = await tx
        .insert(collections)
        .values({ userId, name: c.name, description: c.description, color: c.color, position: i, isDemo: true })
        .returning({ id: collections.id });
      colIds.set(c.key, row.id);
    }
    const now = Date.now();
    const sites = data.websites as Array<{ url: string; collection: string; notes?: string; title: string; description: string | null; faviconUrl: string | null; ogImageUrl: string | null; screenshotPath: string | null }>;
    for (const [i, w] of sites.entries()) {
      const saved = new Date(now - (i * 1.7 + 0.2) * DAY);
      await tx
        .insert(websites)
        .values({
          userId,
          url: w.url,
          normalizedUrl: normalizeUrl(w.url),
          domain: domainOf(w.url),
          title: w.title,
          description: w.description,
          faviconUrl: w.faviconUrl,
          ogImageUrl: w.ogImageUrl,
          screenshotPath: w.screenshotPath,
          notes: w.notes ?? null,
          status: "complete",
          isDemo: true,
          collectionId: colIds.get(w.collection) ?? null,
          createdAt: saved,
          updatedAt: saved,
        })
        .onConflictDoNothing();
    }
  });
}

export async function removeDemoLibrary(userId: string) {
  await withUser(userId, async (tx) => {
    await tx.delete(websites).where(and(eq(websites.userId, userId), eq(websites.isDemo, true)));
    await tx.delete(collections).where(and(eq(collections.userId, userId), eq(collections.isDemo, true)));
    await tx
      .insert(preferences)
      .values({ userId, demoDismissed: true })
      .onConflictDoUpdate({ target: preferences.userId, set: { demoDismissed: true } });
  });
}
