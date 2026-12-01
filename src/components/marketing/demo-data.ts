import "server-only";

import data from "@/server/demo-data.json";
import type { CollectionSummary, SearchHit, WebsiteCard } from "@/server/library";

const collectionsByKey = new Map(data.collections.map(({ key, name, color }) => [key, { id: key, name, color }]));
const today = Date.now();

export const DEMO_WEBSITES: WebsiteCard[] = data.websites.map((site, index) => {
  const createdAt = new Date(today - (index + 1) * 86_400_000);
  const collection = collectionsByKey.get(site.collection) ?? null;
  return {
    id: `preview-${index}`,
    url: site.url,
    title: site.title.split(/ [|–-] /)[0],
    description: site.description ?? null,
    domain: new URL(site.url).hostname.replace(/^www\./, ""),
    notes: site.notes ?? null,
    faviconUrl: site.faviconUrl ?? null,
    ogImageUrl: site.ogImageUrl ?? null,
    screenshotPath: site.screenshotPath ?? null,
    collection,
    collectionId: collection?.id ?? null,
    isDemo: true,
    status: "complete",
    statusMessage: null,
    lockedFields: [],
    createdAt,
    updatedAt: createdAt,
  };
});

export const DEMO_COLLECTIONS: CollectionSummary[] = data.collections.map(({ key, name, description, color }, position) => {
  const savedSites = DEMO_WEBSITES.filter((site) => site.collectionId === key);
  return {
    id: key,
    name,
    description,
    color,
    position,
    createdAt: new Date(today),
    isDemo: true,
    count: savedSites.length,
    previews: savedSites.slice(0, 3).map(({ id, screenshotPath, ogImageUrl, faviconUrl, domain }) => ({
      id, screenshotPath, ogImageUrl, faviconUrl, domain,
    })),
  };
});

export const DEMO_SEARCH_QUERY = "pricing";
export const DEMO_SEARCH_RESULTS: SearchHit[] = DEMO_WEBSITES.flatMap((site) => {
  const matches = Object.entries({ title: site.title, notes: site.notes, description: site.description })
    .filter(([, value]) => value?.toLowerCase().includes(DEMO_SEARCH_QUERY))
    .map(([field]) => field);
  return matches.length > 0 ? [{ ...site, matchedIn: matches }] : [];
});
