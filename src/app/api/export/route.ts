import { headers } from "next/headers";
import { withUser } from "@/db";
import { auth } from "@/lib/auth";
import { listCollections, listWebsites } from "@/server/library";

export const runtime = "nodejs";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Download your library as JSON, or as a bookmarks file any browser can import. */
export async function GET(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return new Response("Unauthorized", { status: 401 });
  const uid = session.user.id;
  const format = new URL(req.url).searchParams.get("format") === "html" ? "html" : "json";
  const { sites, cols } = await withUser(uid, async (tx) => ({
    sites: await listWebsites(tx, uid, { limit: 100000 }),
    cols: await listCollections(tx, uid),
  }));
  const stamp = new Date().toISOString().slice(0, 10);

  if (format === "html") {
    const groups = [...cols.map((c) => ({ name: c.name, items: sites.filter((s) => s.collectionId === c.id) })), { name: "Unsorted", items: sites.filter((s) => !s.collectionId) }];
    const body = groups
      .filter((g) => g.items.length)
      .map(
        (g) =>
          `    <DT><H3>${esc(g.name)}</H3>\n    <DL><p>\n${g.items
            .map((s) => `        <DT><A HREF="${esc(s.url)}" ADD_DATE="${Math.floor(new Date(s.createdAt).getTime() / 1000)}">${esc(s.title)}</A>${s.notes ? `\n        <DD>${esc(s.notes)}` : ""}`)
            .join("\n")}\n    </DL><p>`,
      )
      .join("\n");
    const html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\n<TITLE>Trove</TITLE>\n<H1>Trove</H1>\n<DL><p>\n${body}\n</DL><p>\n`;
    return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "content-disposition": `attachment; filename="trove-bookmarks-${stamp}.html"` } });
  }

  const json = {
    exported_at: new Date().toISOString(),
    collections: cols.map((c) => ({ id: c.id, name: c.name, description: c.description })),
    websites: sites.map((s) => ({ url: s.url, title: s.title, description: s.description, notes: s.notes, collection_id: s.collectionId, saved_at: s.createdAt })),
  };
  return new Response(JSON.stringify(json, null, 2), {
    headers: { "content-type": "application/json", "content-disposition": `attachment; filename="trove-export-${stamp}.json"` },
  });
}
