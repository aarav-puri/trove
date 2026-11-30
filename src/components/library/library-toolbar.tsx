"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LayoutGrid, List, SlidersHorizontal } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { setPreferenceAction } from "@/server/actions";
import { CollectionIcon } from "@/components/ui/glass-folder-cards";

const SORTS = { newest: "Newest first", oldest: "Oldest first", title: "Title A to Z" } as const;

export function LibraryToolbar({
  view,
  collections,
  showCollectionFilter = true,
}: {
  view: "grid" | "list";
  collections: { id: string; name: string; color: string }[];
  showCollectionFilter?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("w");
    router.push(`${pathname}${next.toString() ? `?${next}` : ""}`, { scroll: false });
  };

  const sort = (params.get("sort") as keyof typeof SORTS) ?? "newest";
  const collection = params.get("collection");

  return (
    <div className="flex flex-wrap items-center gap-2">
      {showCollectionFilter && (
        <Select value={collection ?? "all"} onValueChange={(v) => set("collection", v === "all" ? null : (v as string))}>
          <SelectTrigger size="sm" className="h-8 w-44" aria-label="Filter by collection">
            <SlidersHorizontal className="size-3.5 text-muted-foreground" />
            <SelectValue>
              {(v: string) =>
                v === "all" ? "All collections" : v === "none" ? "Unsorted" : (collections.find((c) => c.id === v)?.name ?? "Collection")
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All collections</SelectItem>
            <SelectItem value="none">Unsorted</SelectItem>
            {collections.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                <CollectionIcon color={c.color} /> <span className="truncate">{c.name}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <Select value={sort} onValueChange={(v) => set("sort", v === "newest" ? null : (v as string))}>
        <SelectTrigger size="sm" className="h-8 min-w-36" aria-label="Sort">
          <SelectValue>{(v: keyof typeof SORTS) => SORTS[v]}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {Object.entries(SORTS).map(([k, label]) => (
            <SelectItem key={k} value={k}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <ToggleGroup
        value={[view]}
        onValueChange={(v: string[]) => {
          const next = v[0] as "grid" | "list" | undefined;
          if (!next) return;
          void setPreferenceAction({ defaultView: next });
          set("view", next);
        }}
        variant="outline"
        size="sm"
        aria-label="Layout"
      >
        <ToggleGroupItem value="grid" aria-label="Grid view" className="h-8 w-8">
          <LayoutGrid className="size-3.5" />
        </ToggleGroupItem>
        <ToggleGroupItem value="list" aria-label="List view" className="h-8 w-8">
          <List className="size-3.5" />
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}
