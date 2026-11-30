export type DemoSite = {
  url: string;
  title: string;
  description: string | null;
  domain: string;
  favicon: string | null;
  shot: string | null;
  collection: string;
  notes?: string;
};

/** Simple keyword scoring over the sample library, mirroring the fields the real search covers. */
export function demoSearch(sites: DemoSite[], q: string) {
  const terms = q.toLowerCase().split(/\s+/).filter((t) => t.length > 1);
  if (!terms.length) return [];
  return sites
    .map((s) => {
      const fields = { title: s.title, notes: s.notes ?? "", description: s.description ?? "" };
      const matched = Object.entries(fields)
        .filter(([, v]) => terms.some((t) => v.toLowerCase().includes(t)))
        .map(([k]) => k);
      const score = terms.reduce((n, t) => n + Object.values(fields).filter((v) => v.toLowerCase().includes(t)).length, 0);
      return { site: s, matched, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
}
