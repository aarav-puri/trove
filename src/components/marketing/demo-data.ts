import "server-only";
import data from "@/server/demo-data.json";
export type { DemoSite } from "./demo-search";
import type { DemoSite } from "./demo-search";

/** The sample library (real extraction output) reused for the landing page's live previews. */
const colName = new Map(data.collections.map((c) => [c.key, c.name]));
const colColor = new Map(data.collections.map((c) => [c.name, c.color]));

export const DEMO_SITES: DemoSite[] = (data.websites as Array<Record<string, unknown>>).map((w) => ({
  url: w.url as string,
  title: (w.title as string).split(/ [|–-] /)[0],
  description: (w.description as string | null) ?? null,
  domain: new URL(w.url as string).hostname.replace(/^www\./, ""),
  favicon: (w.faviconUrl as string | null) ?? null,
  shot: w.screenshotPath ? `/${w.screenshotPath as string}` : null,
  collection: colName.get(w.collection as string) ?? "",
  notes: w.notes as string | undefined,
}));

export const DEMO_COLLECTIONS = data.collections.map((c) => ({
  name: c.name,
  description: c.description,
  color: c.color,
  sites: DEMO_SITES.filter((s) => s.collection === c.name),
}));

export const collectionColor = (name: string) => colColor.get(name) ?? "ember";

