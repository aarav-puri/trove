import { sql, type SQL } from "drizzle-orm";
import { boolean, customType, index, integer, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { user } from "./auth";

const tsvector = customType<{ data: string }>({
  dataType() {
    return "tsvector";
  },
});

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const owner = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

export const collections = pgTable(
  "collections",
  {
    id: id(),
    userId: owner(),
    name: text("name").notNull(),
    description: text("description"),
    /** One of the palette keys in src/lib/palette.ts */
    color: text("color").notNull().default("ember"),
    position: integer("position").notNull().default(0),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("collections_user_idx").on(t.userId, t.position)],
);

/** pending: just saved. complete: details read. failed: the page couldn't be read (details can be edited by hand). */
export type FetchStatus = "pending" | "complete" | "failed";

/** A saved website: what it is, what it looks like, and the user's notes about it. */
export const websites = pgTable(
  "websites",
  {
    id: id(),
    userId: owner(),
    collectionId: text("collection_id").references(() => collections.id, { onDelete: "set null" }),
    url: text("url").notNull(),
    normalizedUrl: text("normalized_url").notNull(),
    domain: text("domain").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    faviconUrl: text("favicon_url"),
    ogImageUrl: text("og_image_url"),
    screenshotPath: text("screenshot_path"),
    notes: text("notes"),
    isDemo: boolean("is_demo").notNull().default(false),
    status: text("status").$type<FetchStatus>().notNull().default("pending"),
    statusMessage: text("status_message"),
    /** Fields the user edited by hand; re-fetching never overwrites these. */
    lockedFields: text("locked_fields").array().notNull().default(sql`'{}'::text[]`),
    search: tsvector("search").generatedAlwaysAs(
      (): SQL => sql`
        setweight(to_tsvector('english', coalesce(${websites.title}, '')), 'A') ||
        setweight(to_tsvector('simple', coalesce(${websites.domain}, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(${websites.notes}, '')), 'B') ||
        setweight(to_tsvector('english', coalesce(${websites.description}, '')), 'C')`,
    ),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("websites_user_url_idx").on(t.userId, t.normalizedUrl),
    index("websites_user_created_idx").on(t.userId, t.createdAt),
    index("websites_collection_idx").on(t.collectionId),
    index("websites_search_idx").using("gin", t.search),
  ],
);

export type TokenScope = "library:read" | "notes:read" | "library:write";

/** Personal access tokens for the REST API, the bookmarklet and header-based MCP clients. */
export const apiTokens = pgTable(
  "api_tokens",
  {
    id: id(),
    userId: owner(),
    name: text("name").notNull(),
    /** sha256 of the full token; the token itself is shown once and never stored. */
    tokenHash: text("token_hash").notNull(),
    prefix: text("prefix").notNull(),
    scopes: text("scopes").array().$type<TokenScope[]>().notNull(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("api_tokens_hash_idx").on(t.tokenHash), index("api_tokens_user_idx").on(t.userId)],
);

/** What connected assistants read. Shown on the MCP settings page. */
export const connectionActivity = pgTable(
  "connection_activity",
  {
    id: id(),
    userId: owner(),
    /** "token:<id>" or "oauth:<clientId>" */
    source: text("source").notNull(),
    tool: text("tool").notNull(),
    detail: text("detail"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("connection_activity_user_idx").on(t.userId, t.createdAt)],
);

export const preferences = pgTable("preferences", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  defaultView: text("default_view").$type<"grid" | "list">().notNull().default("grid"),
  demoDismissed: boolean("demo_dismissed").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Website = typeof websites.$inferSelect;
export type Collection = typeof collections.$inferSelect;
export type ApiToken = typeof apiTokens.$inferSelect;
