import "server-only";
import { and, asc, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import type { Tx } from "@/db";
import { collections, websites, type Website } from "@/db/schema/app";

/** Everything except the generated search column. */
export const cardColumns = {
  id: websites.id,
  url: websites.url,
  domain: websites.domain,
  title: websites.title,
  description: websites.description,
  notes: websites.notes,
  faviconUrl: websites.faviconUrl,
  ogImageUrl: websites.ogImageUrl,
  screenshotPath: websites.screenshotPath,
  isDemo: websites.isDemo,
  collectionId: websites.collectionId,
  status: websites.status,
  statusMessage: websites.statusMessage,
  lockedFields: websites.lockedFields,
  createdAt: websites.createdAt,
  updatedAt: websites.updatedAt,
};

export type WebsiteCard = Pick<Website, keyof typeof cardColumns> & {
  collection: { id: string; name: string; color: string } | null;
};

export type LibraryFilters = {
  collectionId?: string | null;
  sort?: "newest" | "oldest" | "title";
  limit?: number;
};

function conditions(userId: string, f: LibraryFilters): SQL[] {
  const conds: SQL[] = [eq(websites.userId, userId)];
  if (f.collectionId === "none") conds.push(sql`${websites.collectionId} is null`);
  else if (f.collectionId) conds.push(eq(websites.collectionId, f.collectionId));
  return conds;
}

async function withCollections(tx: Tx, rows: Omit<WebsiteCard, "collection">[]): Promise<WebsiteCard[]> {
  const ids = [...new Set(rows.map((r) => r.collectionId).filter(Boolean))] as string[];
  const cols = ids.length
    ? await tx.select({ id: collections.id, name: collections.name, color: collections.color }).from(collections).where(inArray(collections.id, ids))
    : [];
  const byId = new Map(cols.map((c) => [c.id, c]));
  return rows.map((r) => ({ ...r, collection: r.collectionId ? (byId.get(r.collectionId) ?? null) : null }));
}

export async function listWebsites(tx: Tx, userId: string, f: LibraryFilters = {}) {
  const order = f.sort === "oldest" ? [asc(websites.createdAt)] : f.sort === "title" ? [asc(sql`lower(${websites.title})`)] : [desc(websites.createdAt)];
  const rows = await tx
    .select(cardColumns)
    .from(websites)
    .where(and(...conditions(userId, f)))
    .orderBy(...order)
    .limit(f.limit ?? 500);
  return withCollections(tx, rows);
}

export async function getWebsite(tx: Tx, userId: string, id: string) {
  const [row] = await tx.select(cardColumns).from(websites).where(and(eq(websites.id, id), eq(websites.userId, userId)));
  if (!row) return null;
  const [card] = await withCollections(tx, [row]);
  return card;
}

/** db.execute returns { rows } on some drivers and an array on postgres-js. */
export function rowsOf<T>(result: unknown): T[] {
  if (Array.isArray(result)) return result as T[];
  return ((result as { rows?: T[] }).rows ?? []) as T[];
}

export async function listCollections(tx: Tx, userId: string) {
  const counts = tx
    .select({ collectionId: websites.collectionId, count: sql<number>`count(*)::int`.as("count") })
    .from(websites)
    .where(eq(websites.userId, userId))
    .groupBy(websites.collectionId)
    .as("counts");
  const rows = await tx
    .select({
      id: collections.id,
      name: collections.name,
      description: collections.description,
      color: collections.color,
      isDemo: collections.isDemo,
      position: collections.position,
      createdAt: collections.createdAt,
      count: sql<number>`coalesce(${counts.count}, 0)`,
    })
    .from(collections)
    .leftJoin(counts, eq(counts.collectionId, collections.id))
    .where(eq(collections.userId, userId))
    .orderBy(asc(collections.position), asc(collections.createdAt));

  type PreviewRow = { collection_id: string; id: string; screenshot_path: string | null; og_image_url: string | null; favicon_url: string | null; domain: string };
  const previewRows = rowsOf<PreviewRow>(
    await tx.execute(
      sql`select collection_id, id, screenshot_path, og_image_url, favicon_url, domain from (
            select w.*, row_number() over (partition by collection_id order by created_at desc) as rn
            from websites w where w.user_id = ${userId} and w.collection_id is not null
          ) x where rn <= 4`,
    ),
  );
  return rows.map((c) => ({
    ...c,
    previews: previewRows
      .filter((p) => p.collection_id === c.id)
      .map((p) => ({ id: p.id, screenshotPath: p.screenshot_path, ogImageUrl: p.og_image_url, faviconUrl: p.favicon_url, domain: p.domain })),
  }));
}

export type CollectionSummary = Awaited<ReturnType<typeof listCollections>>[number];

export type SearchHit = WebsiteCard & { matchedIn: string[] };

/** Search titles, domains, descriptions and (optionally) notes, by whole words or partial matches. */
export async function searchWebsites(tx: Tx, userId: string, query: string, f: LibraryFilters & { includeNotes?: boolean } = {}): Promise<SearchHit[]> {
  const q = query.trim().slice(0, 200);
  if (!q) return [];
  const includeNotes = f.includeNotes !== false;
  const like = `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
  const tsq = sql`websearch_to_tsquery('english', ${q})`;
  const doc = includeNotes
    ? sql`${websites.search}`
    : sql`to_tsvector('english', ${websites.title} || ' ' || ${websites.domain} || ' ' || coalesce(${websites.description}, ''))`;

  const rows = await tx
    .select({
      ...cardColumns,
      rank: sql<number>`ts_rank_cd(${doc}, ${tsq}) + case when ${websites.title} ilike ${like} then 1 else 0 end`.as("rank"),
      inTitle: sql<boolean>`${websites.title} ilike ${like} or to_tsvector('english', ${websites.title}) @@ ${tsq}`,
      inDescription: sql<boolean>`coalesce(${websites.description} ilike ${like} or to_tsvector('english', coalesce(${websites.description}, '')) @@ ${tsq}, false)`,
      inNotes: includeNotes
        ? sql<boolean>`coalesce(${websites.notes} ilike ${like} or to_tsvector('english', coalesce(${websites.notes}, '')) @@ ${tsq}, false)`
        : sql<boolean>`false`,
    })
    .from(websites)
    .where(
      and(
        ...conditions(userId, f),
        or(
          sql`${doc} @@ ${tsq}`,
          ilike(websites.title, like),
          ilike(websites.domain, like),
          ilike(websites.description, like),
          includeNotes ? ilike(websites.notes, like) : undefined,
        ),
      ),
    )
    .orderBy(sql`rank desc`)
    .limit(60);

  const cards = await withCollections(tx, rows);
  return cards.map((c, i) => ({
    ...c,
    notes: includeNotes ? c.notes : null,
    matchedIn: [rows[i].inTitle && "title", rows[i].inDescription && "description", rows[i].inNotes && "notes"].filter(Boolean) as string[],
  }));
}
