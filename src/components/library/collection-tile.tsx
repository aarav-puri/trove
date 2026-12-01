"use client";

import Link from "next/link";
import { imageSrc, pluralize } from "@/lib/format";
import { GlassFolderCover } from "@/components/ui/glass-folder-cards";
import { cn } from "@/lib/utils";
import { useCollectionDrop } from "./collection-drop";
import type { CollectionSummary } from "@/server/library";

export function CollectionTile({ c, href, acceptWebsiteDrops = false }: { c: CollectionSummary; href?: string; acceptWebsiteDrops?: boolean }) {
  const { isOver, dropHandlers } = useCollectionDrop(c.id, c.name);
  return (
    <Link
      href={href ?? `/app/collections/${c.id}`}
      {...(acceptWebsiteDrops ? dropHandlers : {})}
      data-drop-active={isOver || undefined}
      className={cn(
        "group/tile flex flex-col rounded-xl border bg-card p-1.5 transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-[0_12px_32px_-16px_oklch(0.2_0.01_60/0.25)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        isOver && "ring-2 ring-ring/60",
      )}
    >
      <CollectionContents collection={c} />
    </Link>
  );
}

export function CollectionContents({ collection: c }: { collection: Pick<CollectionSummary, "name" | "description" | "color" | "count" | "previews"> }) {
  const previews = c.previews.flatMap(({ id, screenshotPath, ogImageUrl }) => {
    const src = imageSrc(screenshotPath) ?? ogImageUrl;
    return src ? [{ id, src }] : [];
  }).slice(0, 3);
  return (
    <>
      <GlassFolderCover color={c.color} previews={previews} />
      <div className="px-2 pb-1.5 pt-2.5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="truncate text-[15px] font-medium tracking-[-0.01em]">{c.name}</h3>
          <span className="tabular shrink-0 text-xs text-muted-foreground">{pluralize(Number(c.count), "site")}</span>
        </div>
        {c.description && <p className="mt-0.5 line-clamp-1 text-[13px] text-muted-foreground">{c.description}</p>}
      </div>
    </>
  );
}
