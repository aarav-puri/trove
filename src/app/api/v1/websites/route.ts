import { after } from "next/server";
import { z } from "zod";
import { withUser } from "@/db";
import { appUrl } from "@/lib/config";
import { apiPrincipal, cors, forbidden, unauthorized } from "@/server/api-auth";
import { listWebsites, searchWebsites, type WebsiteCard } from "@/server/library";
import { createWebsite, processWebsite, SaveError } from "@/server/pipeline";
import { logActivity } from "@/server/tokens";

export const runtime = "nodejs";

export function serialize(w: WebsiteCard, notes: boolean) {
  return {
    id: w.id,
    url: w.url,
    domain: w.domain,
    title: w.title,
    description: w.description,
    collection: w.collection ? { id: w.collection.id, name: w.collection.name } : null,
    favicon_url: w.faviconUrl,
    image_url: w.ogImageUrl,
    saved_at: w.createdAt,
    ...(notes ? { notes: w.notes } : {}),
    app_url: `${appUrl()}/app/w/${w.id}`,
  };
}

export const OPTIONS = () => cors(new Response(null, { status: 204 }));

/** GET /api/v1/websites?q=&collection=&limit= */
export async function GET(req: Request) {
  const p = await apiPrincipal(req);
  if (!p) return cors(unauthorized());
  const url = new URL(req.url);
  const q = url.searchParams.get("q");
  const limit = Math.min(Number(url.searchParams.get("limit")) || 50, 200);
  const f = { collectionId: url.searchParams.get("collection") };
  const notes = p.scopes.includes("notes:read");
  if (p.source !== "session") await logActivity(p, "rest:list_websites", q ?? undefined);
  const items = await withUser(p.userId, (tx) =>
    q ? searchWebsites(tx, p.userId, q, { ...f, includeNotes: notes }) : listWebsites(tx, p.userId, { ...f, limit }),
  );
  return cors(Response.json({ data: items.slice(0, limit).map((w) => serialize(w, notes)) }));
}

const body = z.object({
  url: z.string().min(3),
  title: z.string().optional(),
  notes: z.string().optional(),
  collection_id: z.string().optional(),
});

/** POST /api/v1/websites  { url, title?, notes?, collection_id? } */
export async function POST(req: Request) {
  const p = await apiPrincipal(req);
  if (!p) return cors(unauthorized());
  if (!p.scopes.includes("library:write")) return cors(forbidden("library:write"));
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return cors(Response.json({ error: "Send JSON with at least a url." }, { status: 400 }));
  try {
    const res = await createWebsite(p.userId, { ...parsed.data, collectionId: parsed.data.collection_id });
    if (!res.duplicate) after(() => processWebsite(p.userId, res.id));
    if (p.source !== "session") await logActivity(p, "rest:save_website", parsed.data.url);
    return cors(Response.json({ id: res.id, duplicate: res.duplicate, app_url: `${appUrl()}/app/w/${res.id}` }, { status: res.duplicate ? 200 : 201 }));
  } catch (err) {
    return cors(Response.json({ error: err instanceof SaveError ? err.message : "Couldn't save that link." }, { status: 422 }));
  }
}
