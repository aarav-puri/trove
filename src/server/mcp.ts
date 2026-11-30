import "server-only";
import { McpServer } from "@modelcontextprotocol/server";
import fs from "node:fs/promises";
import path from "node:path";
import { and, eq, ilike, isNotNull, or, sql } from "drizzle-orm";
import { z } from "zod";
import { withUser } from "@/db";
import { collections, websites } from "@/db/schema/app";
import { appUrl } from "@/lib/config";
import { getWebsite, listCollections, listWebsites, searchWebsites, type WebsiteCard } from "./library";
import { createWebsite, processWebsite } from "./pipeline";
import { MEDIA_DIR } from "./screenshot";
import { logActivity, type Principal } from "./tokens";

const READ_ONLY = { readOnlyHint: true, openWorldHint: false, destructiveHint: false } as const;

function cardForAssistant(w: WebsiteCard, canReadNotes: boolean) {
  return {
    id: w.id,
    title: w.title,
    url: w.url,
    domain: w.domain,
    description: w.description,
    collection: w.collection?.name ?? null,
    saved_at: w.createdAt.toISOString(),
    ...(canReadNotes ? { notes: w.notes } : {}),
    library_link: `${appUrl()}/app/w/${w.id}`,
  };
}

/** The saved screenshot as base64 JPEG, so assistants can see what the site looks like. */
async function screenshotData(screenshotPath: string | null) {
  if (!screenshotPath) return null;
  const file = screenshotPath.startsWith("demo/")
    ? path.join(process.cwd(), "public", screenshotPath)
    : path.join(MEDIA_DIR, path.basename(screenshotPath));
  try {
    return (await fs.readFile(file)).toString("base64");
  } catch {
    return null;
  }
}

const json = (value: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }] });
const fail = (message: string) => ({ content: [{ type: "text" as const, text: message }], isError: true });

async function resolveCollection(userId: string, nameOrId: string) {
  return withUser(userId, async (tx) => {
    const [c] = await tx
      .select({ id: collections.id, name: collections.name, description: collections.description })
      .from(collections)
      .where(and(eq(collections.userId, userId), or(eq(collections.id, nameOrId), ilike(collections.name, nameOrId), ilike(collections.name, `%${nameOrId}%`))))
      .limit(1);
    return c ?? null;
  });
}

/**
 * Build an MCP server bound to one authenticated user.
 * Every tool reads through withUser(), so Postgres RLS limits results to this user's rows.
 */
export function createLibraryServer(p: Principal) {
  const canReadNotes = p.scopes.includes("notes:read");
  const canWrite = p.scopes.includes("library:write");
  const server = new McpServer(
    { name: "trove-library", title: "Trove library", version: "1.0.0" },
    {
      instructions:
        "Trove is the user's library of websites they like, kept as design references. " +
        "When you build or restyle UI for this user, search Trove first and use what they saved (layouts, type, colour, motion, components) to match their taste. " +
        "Use get_website_details to see a site's screenshot and read the user's notes on what they liked about it. " +
        "Results only include what the user explicitly saved; never imply you can see their browsing history. " +
        "When you mention a saved website, include its url." +
        (canReadNotes ? "" : " The user has not shared their personal notes with this connection."),
    },
  );

  server.registerTool(
    "search_saved_websites",
    {
      title: "Search saved websites",
      description:
        "Search the user's saved design references by keyword (e.g. 'dark landing page', 'gradient', 'pricing'). Matches titles, domains, descriptions" +
        (canReadNotes ? " and the user's notes." : "."),
      inputSchema: z.object({
        query: z.string().min(1).describe("What to look for"),
        collection: z.string().optional().describe("Limit to a collection (name or id)"),
        limit: z.number().int().min(1).max(25).optional(),
      }),
      annotations: READ_ONLY,
    },
    async ({ query, collection, limit }) => {
      await logActivity(p, "search_saved_websites", query);
      const col = collection ? await resolveCollection(p.userId, collection) : null;
      if (collection && !col) return fail(`No collection named "${collection}".`);
      const hits = await withUser(p.userId, (tx) => searchWebsites(tx, p.userId, query, { collectionId: col?.id, includeNotes: canReadNotes }));
      return json({ query, total: hits.length, results: hits.slice(0, limit ?? 10).map((h) => ({ ...cardForAssistant(h, canReadNotes), matched_in: h.matchedIn })) });
    },
  );

  server.registerTool(
    "get_website_details",
    {
      title: "Get website details",
      description: "One saved website: its details" + (canReadNotes ? ", the user's notes" : "") + " and a screenshot of the page.",
      inputSchema: z.object({
        id: z.string().optional().describe("Website id from a search result"),
        url: z.string().optional().describe("Or the website's URL"),
        include_screenshot: z.boolean().optional().describe("Default true"),
      }),
      annotations: READ_ONLY,
    },
    async ({ id, url, include_screenshot }) => {
      await logActivity(p, "get_website_details", id ?? url);
      let websiteId = id;
      if (!websiteId && url) {
        const host = url.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");
        const [row] = await withUser(p.userId, (tx) =>
          tx.select({ id: websites.id }).from(websites).where(and(eq(websites.userId, p.userId), or(ilike(websites.url, `%${host}%`), eq(websites.domain, host)))).limit(1),
        );
        websiteId = row?.id;
      }
      if (!websiteId) return fail("Provide the id or url of a saved website.");
      const w = await withUser(p.userId, (tx) => getWebsite(tx, p.userId, websiteId!));
      if (!w) return fail("That website isn't in the library.");
      const content: ({ type: "text"; text: string } | { type: "image"; data: string; mimeType: string })[] = [
        { type: "text", text: JSON.stringify(cardForAssistant(w, canReadNotes), null, 2) },
      ];
      const shot = include_screenshot === false ? null : await screenshotData(w.screenshotPath);
      if (shot) content.push({ type: "image", data: shot, mimeType: "image/jpeg" });
      return { content };
    },
  );

  server.registerTool(
    "get_saved_websites",
    {
      title: "Get saved websites",
      description: "Recently saved websites, optionally from one collection.",
      inputSchema: z.object({
        collection: z.string().optional(),
        sort: z.enum(["newest", "oldest", "title"]).optional(),
        limit: z.number().int().min(1).max(100).optional(),
      }),
      annotations: READ_ONLY,
    },
    async ({ collection, sort, limit }) => {
      await logActivity(p, "get_saved_websites", collection);
      const col = collection ? await resolveCollection(p.userId, collection) : null;
      if (collection && !col) return fail(`No collection named "${collection}".`);
      const items = await withUser(p.userId, (tx) => listWebsites(tx, p.userId, { collectionId: col?.id, sort, limit: limit ?? 30 }));
      return json(items.map((w) => cardForAssistant(w, canReadNotes)));
    },
  );

  server.registerTool(
    "list_collections",
    {
      title: "List collections",
      description: "The user's collections with descriptions and website counts.",
      inputSchema: z.object({}),
      annotations: READ_ONLY,
    },
    async () => {
      await logActivity(p, "list_collections");
      const cols = await withUser(p.userId, (tx) => listCollections(tx, p.userId));
      return json(cols.map((c) => ({ id: c.id, name: c.name, description: c.description, website_count: Number(c.count) })));
    },
  );

  server.registerTool(
    "get_collection",
    {
      title: "Get collection",
      description: "All websites in one collection.",
      inputSchema: z.object({ collection: z.string().describe("Collection name or id") }),
      annotations: READ_ONLY,
    },
    async ({ collection }) => {
      await logActivity(p, "get_collection", collection);
      const col = await resolveCollection(p.userId, collection);
      if (!col) return fail(`No collection named "${collection}".`);
      const items = await withUser(p.userId, (tx) => listWebsites(tx, p.userId, { collectionId: col.id, limit: 200 }));
      return json({ ...col, websites: items.map((w) => cardForAssistant(w, canReadNotes)) });
    },
  );

  if (canReadNotes) {
    server.registerTool(
      "get_user_notes",
      {
        title: "Get notes",
        description: "The user's notes on saved websites: what they liked about each one.",
        inputSchema: z.object({ query: z.string().optional().describe("Only notes containing this text") }),
        annotations: READ_ONLY,
      },
      async ({ query }) => {
        await logActivity(p, "get_user_notes", query);
        const rows = await withUser(p.userId, (tx) =>
          tx
            .select({ id: websites.id, title: websites.title, url: websites.url, notes: websites.notes })
            .from(websites)
            .where(and(eq(websites.userId, p.userId), isNotNull(websites.notes), sql`${websites.notes} <> ''`, query ? ilike(websites.notes, `%${query}%`) : undefined))
            .limit(200),
        );
        return json(rows);
      },
    );
  }

  if (canWrite) {
    server.registerTool(
      "save_website",
      {
        title: "Save a website",
        description: "Save a website to the user's library. Only call this when the user asks you to save something.",
        inputSchema: z.object({ url: z.string(), notes: z.string().optional(), collection: z.string().optional() }),
        annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
      },
      async ({ url, notes, collection }) => {
        await logActivity(p, "save_website", url);
        const col = collection ? await resolveCollection(p.userId, collection) : null;
        try {
          const res = await createWebsite(p.userId, { url, notes, collectionId: col?.id });
          if (!res.duplicate) void processWebsite(p.userId, res.id);
          return json({ id: res.id, already_saved: res.duplicate, library_link: `${appUrl()}/app/w/${res.id}` });
        } catch (err) {
          return fail((err as Error).message);
        }
      },
    );
  }

  return server;
}
