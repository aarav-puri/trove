"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Kbd } from "@/components/app/app-ui";
import type { SearchHit } from "@/server/library";
import { shortDate } from "@/lib/format";
import { CollectionIcon } from "@/components/ui/glass-folder-cards";
import { Favicon, WebsiteThumb } from "./website-visuals";
import { useWebsitePanel } from "./website-panel";

export function SearchControls({ initialQuery, collections }: { initialQuery: string; collections: { id: string; name: string; color: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(initialQuery);
  useEffect(() => setQ(initialQuery), [initialQuery]);

  const push = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    next.delete("w");
    router.replace(`${pathname}?${next}`, { scroll: false });
  };

  // Search as you type, lightly debounced.
  useEffect(() => {
    if (q === initialQuery) return;
    const t = setTimeout(() => push({ q: q.trim() || null }), 280);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div className="mt-6 grid gap-3">
      <SearchQueryField query={q} onChange={setQ} autoFocus />
      <div className="flex flex-wrap items-center gap-2">
        <Select value={params.get("collection") ?? "all"} onValueChange={(v) => push({ collection: v === "all" ? null : (v as string) })}>
          <SelectTrigger size="sm" className="h-8 w-44" aria-label="Collection">
            <SelectValue>{(v: string) => (v === "all" ? "Any collection" : (collections.find((c) => c.id === v)?.name ?? "Collection"))}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any collection</SelectItem>
            {collections.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                <CollectionIcon color={c.color} /> <span className="truncate">{c.name}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="ml-auto hidden text-[12px] text-muted-foreground md:inline">
          Quick search anywhere with <Kbd>⌘K</Kbd>
        </span>
      </div>
    </div>
  );
}

export function SearchQueryField({ query, onChange, autoFocus }: { query: string; onChange?: (query: string) => void; autoFocus?: boolean }) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
      <input
        autoFocus={autoFocus}
        value={query}
        readOnly={!onChange}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder="Try “dark landing page” or “nice typography”"
        aria-label="Search your library"
        className="h-14 w-full rounded-2xl border bg-card pl-12 pr-24 text-[17px] shadow-[0_1px_0_oklch(0_0_0/0.03),0_12px_32px_-20px_oklch(0.2_0.01_60/0.25)] outline-none transition-shadow placeholder:text-muted-foreground/70 focus:border-ring focus:ring-4 focus:ring-ring/15"
      />
      <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-2">
        {query && onChange && (
          <button type="button" onClick={() => onChange("")} aria-label="Clear search" className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="size-4" />
          </button>
        )}
      </div>
    </div>
  );
}

export function SearchResults({ query, hits }: { query: string; hits: SearchHit[] }) {
  const { open } = useWebsitePanel();
  if (!query) return null;
  if (hits.length === 0) {
    return (
      <div className="rounded-xl border border-dashed px-6 py-14 text-center">
        <p className="text-[15px]">Nothing in your library matches “{query}”.</p>
        <p className="mt-1 text-[13px] text-muted-foreground">Try fewer or broader words.</p>
      </div>
    );
  }
  return (
    <div>
      <p className="tabular mb-3 text-[13px] text-muted-foreground">
        {hits.length} {hits.length === 1 ? "result" : "results"}
      </p>
      <ul className="divide-y overflow-hidden rounded-xl border bg-card">
        {hits.map((h) => (
          <li key={h.id} className="group/card relative grid grid-cols-1 gap-4 p-4 transition-colors hover:bg-muted/50 sm:grid-cols-[132px_1fr]">
            <button type="button" onClick={() => open(h.id)} className="absolute inset-0 z-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring" aria-label={`Open ${h.title}`} />
            <div className="pointer-events-none relative hidden overflow-hidden rounded-md ring-1 ring-foreground/[0.07] sm:block">
              <WebsiteThumb screenshotPath={h.screenshotPath} ogImageUrl={h.ogImageUrl} title={h.title} domain={h.domain} faviconUrl={h.faviconUrl} />
            </div>
            <div className="pointer-events-none relative min-w-0">
              <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
                <Favicon src={h.faviconUrl} domain={h.domain} />
                {h.domain}
                {h.collection && (
                  <>
                    <span aria-hidden>·</span>
                    <CollectionIcon color={h.collection.color} /> {h.collection.name}
                  </>
                )}
                <span aria-hidden>·</span>
                <span className="tabular">{shortDate(h.createdAt)}</span>
              </div>
              <p className="mt-1 truncate text-[15px] font-medium">{h.title}</p>
              <p className="mt-1 line-clamp-2 text-[13px] leading-5 text-muted-foreground">{h.notes || h.description}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {h.matchedIn.map((m) => (
                  <span key={m} className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                    in {m}
                  </span>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
