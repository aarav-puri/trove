"use client";

import { ArrowUpRight } from "lucide-react";
import type { WebsiteCard as Card } from "@/server/library";
import { cn } from "@/lib/utils";
import { CollectionIcon } from "@/components/ui/glass-folder-cards";
import { relativeTime, shortDate } from "@/lib/format";
import { Favicon, WebsiteThumb } from "./website-visuals";
import { useWebsitePanel } from "./website-panel";
import { startWebsiteDrag } from "./collection-drop";

function VisitButton({ url, domain, className }: { url: string; domain: string; className?: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      draggable={false}
      onClick={(e) => e.stopPropagation()}
      aria-label={`Visit ${domain}`}
      className={cn("inline-flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground", className)}
    >
      <ArrowUpRight className="size-4" strokeWidth={1.75} />
    </a>
  );
}

export function WebsiteCard({ site, priority, draggable }: { site: Card; priority?: boolean; draggable?: boolean }) {
  const { open } = useWebsitePanel();
  return (
    <article
      draggable={draggable}
      onDragStart={draggable ? (event) => startWebsiteDrag(event, site.id) : undefined}
      className="group/card relative flex flex-col rounded-xl border bg-card transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-[0_12px_32px_-16px_oklch(0.2_0.01_60/0.25)]"
    >
      <button
        type="button"
        onClick={() => open(site.id)}
        className="absolute inset-0 z-0 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        aria-label={`Open ${site.title}`}
      />
      <div className="pointer-events-none relative p-1.5 pb-0">
        <WebsiteThumb
          screenshotPath={site.screenshotPath}
          ogImageUrl={site.ogImageUrl}
          title={site.title}
          domain={site.domain}
          faviconUrl={site.faviconUrl}
          pending={site.status === "pending" && !site.screenshotPath}
          priority={priority}
          className="rounded-[9px] ring-1 ring-foreground/[0.06] ring-inset"
        />
      </div>
      <VisitButton
        url={site.url}
        domain={site.domain}
        className="absolute right-3 top-3 z-10 bg-background/90 opacity-0 shadow-sm ring-1 ring-foreground/10 backdrop-blur-sm transition-opacity group-hover/card:opacity-100 group-focus-within/card:opacity-100"
      />
      <div className="pointer-events-none relative flex flex-1 flex-col gap-2 px-3.5 pb-3.5 pt-3">
        <div className="flex items-center gap-2">
          <Favicon src={site.faviconUrl} domain={site.domain} />
          <span className="truncate text-xs text-muted-foreground">{site.domain}</span>
        </div>
        <h3 className="line-clamp-1 text-[15px] font-medium leading-snug tracking-[-0.01em]">{site.title}</h3>
        {site.notes ? (
          <p className="line-clamp-2 min-h-[2.5rem] text-[13px] leading-5 text-foreground/75">{site.notes}</p>
        ) : (
          <p className="line-clamp-2 min-h-[2.5rem] text-[13px] leading-5 text-muted-foreground">{site.description || " "}</p>
        )}
        <div className="mt-auto flex items-center gap-2 border-t border-dashed pt-2.5 text-[11.5px] text-muted-foreground">
          {site.collection ? (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <CollectionIcon color={site.collection.color} />
              <span className="truncate">{site.collection.name}</span>
            </span>
          ) : (
            <span className="text-muted-foreground/60">Unsorted</span>
          )}
          <time className="tabular ml-auto shrink-0" dateTime={new Date(site.createdAt).toISOString()} title={`Saved ${shortDate(site.createdAt)}`}>
            {relativeTime(site.createdAt)}
          </time>
        </div>
      </div>
    </article>
  );
}

export function WebsiteRow({ site, draggable }: { site: Card; draggable?: boolean }) {
  const { open } = useWebsitePanel();
  return (
    <div
      draggable={draggable}
      onDragStart={draggable ? (event) => startWebsiteDrag(event, site.id) : undefined}
      className="group/card relative grid grid-cols-[auto_1fr_auto] items-center gap-4 border-b px-3 py-2.5 transition-colors last:border-b-0 hover:bg-muted/60 md:grid-cols-[auto_minmax(0,2.4fr)_minmax(0,1fr)_5.5rem_auto]"
    >
      <button type="button" onClick={() => open(site.id)} className={cn("absolute inset-0 z-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", draggable && "cursor-grab active:cursor-grabbing")} aria-label={`Open ${site.title}`} />
      <div className="pointer-events-none relative hidden w-20 overflow-hidden rounded-md ring-1 ring-foreground/[0.07] sm:block">
        <WebsiteThumb screenshotPath={site.screenshotPath} ogImageUrl={site.ogImageUrl} title={site.title} domain={site.domain} faviconUrl={site.faviconUrl} />
      </div>
      <Favicon src={site.faviconUrl} domain={site.domain} className="pointer-events-none relative sm:hidden" />
      <div className="pointer-events-none relative min-w-0">
        <p className="truncate text-sm font-medium">{site.title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {site.domain}
          {site.notes ? ` · ${site.notes}` : ""}
        </p>
      </div>
      <div className="pointer-events-none relative hidden min-w-0 items-center gap-1.5 text-xs text-muted-foreground md:flex">
        {site.collection ? (
          <>
            <CollectionIcon color={site.collection.color} />
            <span className="truncate">{site.collection.name}</span>
          </>
        ) : (
          <span className="text-muted-foreground/60">Unsorted</span>
        )}
      </div>
      <time className="tabular pointer-events-none relative hidden text-right text-xs text-muted-foreground md:block">{shortDate(site.createdAt)}</time>
      <VisitButton url={site.url} domain={site.domain} className="relative z-10" />
    </div>
  );
}
