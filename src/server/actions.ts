"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { withUser } from "@/db";
import { apiTokens, collections, preferences, websites, type TokenScope } from "@/db/schema/app";
import { revokeOAuthClient } from "./connections";
import { getSession } from "./session";
import { createWebsite, processWebsite, SaveError } from "./pipeline";
import { removeDemoLibrary } from "./demo";
import { createApiToken } from "./tokens";

type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

async function userId() {
  const s = await getSession();
  if (!s) throw new Error("You need to sign in.");
  return s.user.id;
}

function done() {
  revalidatePath("/app", "layout");
}

export async function saveWebsiteAction(input: {
  url: string;
  title?: string;
  notes?: string;
  collectionId?: string | null;
}): Promise<Result<{ id: string; duplicate: boolean }>> {
  try {
    const uid = await userId();
    const res = await createWebsite(uid, input);
    if (!res.duplicate) after(() => processWebsite(uid, res.id));
    done();
    return { ok: true, data: res };
  } catch (err) {
    return { ok: false, error: err instanceof SaveError ? err.message : "Couldn't save that link." };
  }
}

const editSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  notes: z.string().max(20000).nullable().optional(),
  url: z.string().url().optional(),
});

export async function updateWebsiteAction(id: string, patch: z.infer<typeof editSchema>): Promise<Result> {
  const uid = await userId();
  const parsed = editSchema.safeParse(patch);
  if (!parsed.success) return { ok: false, error: "Please check the fields and try again." };
  const p = parsed.data;
  await withUser(uid, async (tx) => {
    const [row] = await tx.select({ locked: websites.lockedFields }).from(websites).where(and(eq(websites.id, id), eq(websites.userId, uid)));
    if (!row) return;
    const locked = new Set(row.locked);
    if (p.title !== undefined) locked.add("title");
    if (p.description !== undefined) locked.add("description");
    await tx
      .update(websites)
      .set({
        ...(p.title !== undefined ? { title: p.title } : {}),
        ...(p.description !== undefined ? { description: p.description || null } : {}),
        ...(p.notes !== undefined ? { notes: p.notes?.trim() || null } : {}),
        ...(p.url ? { url: p.url } : {}),
        lockedFields: [...locked],
        updatedAt: new Date(),
      })
      .where(and(eq(websites.id, id), eq(websites.userId, uid)));
  });
  done();
  return { ok: true, data: undefined };
}

export async function moveToCollectionAction(ids: string[], collectionId: string | null): Promise<Result> {
  const uid = await userId();
  const result: Result = await withUser(uid, async (tx) => {
    if (collectionId) {
      const [c] = await tx.select({ id: collections.id }).from(collections).where(and(eq(collections.id, collectionId), eq(collections.userId, uid)));
      if (!c) return { ok: false, error: "Collection not found." };
    }
    const moved = await tx.update(websites)
      .set({ collectionId, updatedAt: new Date() })
      .where(and(inArray(websites.id, ids), eq(websites.userId, uid)))
      .returning({ id: websites.id });
    if (!moved.length) return { ok: false, error: "Website not found." };
    return { ok: true, data: undefined };
  });
  if (result.ok) done();
  return result;
}

export async function deleteWebsitesAction(ids: string[]): Promise<Result> {
  const uid = await userId();
  await withUser(uid, async (tx) => {
    await tx.delete(websites).where(and(inArray(websites.id, ids), eq(websites.userId, uid)));
  });
  done();
  return { ok: true, data: undefined };
}

export async function refetchWebsiteAction(id: string): Promise<Result> {
  const uid = await userId();
  await withUser(uid, (tx) =>
    tx.update(websites).set({ status: "pending" }).where(and(eq(websites.id, id), eq(websites.userId, uid))),
  );
  after(() => processWebsite(uid, id));
  done();
  return { ok: true, data: undefined };
}

const collectionSchema = z.object({
  name: z.string().trim().min(1, "Give it a name").max(60),
  description: z.string().trim().max(300).nullable().optional(),
  color: z.enum(["ember", "sage", "sky", "plum", "butter", "slate"]).optional(),
});

export async function createCollectionAction(input: z.infer<typeof collectionSchema>): Promise<Result<{ id: string }>> {
  const uid = await userId();
  const parsed = collectionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid collection" };
  const id = await withUser(uid, async (tx) => {
    const [{ max }] = await tx.select({ max: sql<number>`coalesce(max(${collections.position}), -1)` }).from(collections).where(eq(collections.userId, uid));
    const [row] = await tx
      .insert(collections)
      .values({ userId: uid, name: parsed.data.name, description: parsed.data.description || null, color: parsed.data.color ?? "ember", position: Number(max) + 1 })
      .returning({ id: collections.id });
    return row.id;
  });
  done();
  return { ok: true, data: { id } };
}

export async function updateCollectionAction(id: string, input: z.infer<typeof collectionSchema>): Promise<Result> {
  const uid = await userId();
  const parsed = collectionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid collection" };
  await withUser(uid, (tx) =>
    tx
      .update(collections)
      .set({ name: parsed.data.name, description: parsed.data.description || null, ...(parsed.data.color ? { color: parsed.data.color } : {}), updatedAt: new Date() })
      .where(and(eq(collections.id, id), eq(collections.userId, uid))),
  );
  done();
  return { ok: true, data: undefined };
}

export async function reorderCollectionsAction(ids: string[]): Promise<Result> {
  const uid = await userId();
  await withUser(uid, async (tx) => {
    for (const [i, id] of ids.entries()) {
      await tx.update(collections).set({ position: i }).where(and(eq(collections.id, id), eq(collections.userId, uid)));
    }
  });
  done();
  return { ok: true, data: undefined };
}

export async function deleteCollectionAction(id: string): Promise<Result> {
  const uid = await userId();
  await withUser(uid, (tx) => tx.delete(collections).where(and(eq(collections.id, id), eq(collections.userId, uid))));
  done();
  return { ok: true, data: undefined };
}

export async function removeDemoAction(): Promise<Result> {
  const uid = await userId();
  await removeDemoLibrary(uid);
  done();
  return { ok: true, data: undefined };
}

export async function setPreferenceAction(patch: { defaultView?: "grid" | "list" }): Promise<Result> {
  const uid = await userId();
  await withUser(uid, (tx) =>
    tx
      .insert(preferences)
      .values({ userId: uid, ...patch })
      .onConflictDoUpdate({ target: preferences.userId, set: { ...patch, updatedAt: new Date() } }),
  );
  return { ok: true, data: undefined };
}

export async function createTokenAction(name: string, scopes: TokenScope[]): Promise<Result<{ token: string }>> {
  const uid = await userId();
  const token = await createApiToken(uid, name, scopes);
  revalidatePath("/app/settings/mcp");
  return { ok: true, data: { token } };
}

export async function revokeTokenAction(id: string): Promise<Result> {
  const uid = await userId();
  await withUser(uid, (tx) =>
    tx.update(apiTokens).set({ revokedAt: new Date() }).where(and(eq(apiTokens.id, id), eq(apiTokens.userId, uid), isNull(apiTokens.revokedAt))),
  );
  revalidatePath("/app/settings/mcp");
  return { ok: true, data: undefined };
}

/** Disconnect an OAuth client (Claude, ChatGPT...): delete consent and every token it holds. */
export async function disconnectClientAction(clientId: string): Promise<Result> {
  const uid = await userId();
  await revokeOAuthClient(uid, clientId);
  revalidatePath("/app/settings/mcp");
  return { ok: true, data: undefined };
}

export async function getWebsiteDetailAction(id: string) {
  const uid = await userId();
  const { getWebsite, listCollections } = await import("./library");
  return withUser(uid, async (tx) => {
    const website = await getWebsite(tx, uid, id);
    if (!website) return null;
    // Recover saves interrupted by a server restart: re-queue anything pending for over two minutes.
    if (website.status === "pending" && Date.now() - new Date(website.updatedAt).getTime() > 120_000) after(() => processWebsite(uid, id));
    const cols = await listCollections(tx, uid);
    return { website, collections: cols.map((c) => ({ id: c.id, name: c.name, color: c.color })) };
  });
}

export type WebsiteDetailPayload = NonNullable<Awaited<ReturnType<typeof getWebsiteDetailAction>>>;

export async function quickSearchAction(query: string) {
  const uid = await userId();
  const { searchWebsites } = await import("./library");
  if (!query.trim()) return [];
  const hits = await withUser(uid, (tx) => searchWebsites(tx, uid, query, {}));
  return hits.slice(0, 8).map((h) => ({ id: h.id, title: h.title, domain: h.domain, faviconUrl: h.faviconUrl, matchedIn: h.matchedIn }));
}
