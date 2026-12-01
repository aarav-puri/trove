import { Library, Plus, Search } from "lucide-react";
import { AppBar, PageTitle, SectionHeading } from "@/components/app/page-header";
import { Logo } from "@/components/brand/logo";
import { CollectionContents } from "@/components/library/collection-tile";
import { SearchQueryField, SearchResults } from "@/components/library/search-view";
import { WebsiteCard } from "@/components/library/website-card";
import { WebsiteDetailHeading, WebsiteDetailPreview } from "@/components/library/website-detail";
import { Favicon } from "@/components/library/website-visuals";
import { Button } from "@/components/ui/button";
import { CollectionIcon } from "@/components/ui/glass-folder-cards";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { DEMO_COLLECTIONS, DEMO_SEARCH_QUERY, DEMO_SEARCH_RESULTS, DEMO_WEBSITES } from "./demo-data";

function AppPreview({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div role="img" aria-label={label} className={cn("dark w-full min-w-0 overflow-hidden rounded-xl border border-border bg-background text-foreground shadow-sm", className)}>
      <div inert>{children}</div>
    </div>
  );
}

export function LibraryPreview() {
  return (
    <AppPreview label="Trove’s dark library showing recently saved websites and their collections" className="shadow-[0_40px_80px_-40px_oklch(0.25_0.04_50/0.45)]">
      <div className="grid lg:grid-cols-[12rem_minmax(0,1fr)]">
        <aside className="hidden border-r bg-sidebar p-3 text-sidebar-foreground lg:block">
          <div className="px-1 pb-4 pt-1"><Logo /></div>
          <div className="grid gap-1 text-[13px]">
            <div className="flex items-center gap-2 rounded-lg bg-sidebar-accent px-2 py-1.5 text-sidebar-accent-foreground">
              <Library className="size-4" /> Library
              <span className="ml-auto tabular text-xs text-muted-foreground">{DEMO_WEBSITES.length}</span>
            </div>
            <div className="flex items-center gap-2 px-2 py-1.5"><Search className="size-4" /> Search</div>
          </div>
          <p className="mb-2 mt-5 px-2 text-xs font-medium text-muted-foreground">Collections</p>
          <ul className="grid gap-1">
            {DEMO_COLLECTIONS.map((collection) => (
              <li key={collection.id} className="flex items-center gap-2 px-2 py-1 text-[13px]">
                <CollectionIcon color={collection.color} />
                <span className="truncate">{collection.name}</span>
                <span className="ml-auto tabular text-xs text-muted-foreground">{collection.count}</span>
              </li>
            ))}
          </ul>
        </aside>
        <div className="min-w-0">
          <AppBar crumbs={<span className="font-medium text-foreground">Library</span>}>
            <Button size="sm" className="h-8 gap-1.5 px-3"><Plus className="size-3.5" /> Save website</Button>
          </AppBar>
          <div className="px-4 pb-5 md:px-6 md:pb-7">
            <PageTitle title="Library" as="h2" />
            <div className="mt-5 md:mt-7">
              <SectionHeading title="Recently saved" />
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {DEMO_WEBSITES.slice(0, 3).map((site, index) => (
                  <div key={site.id} className={cn("min-w-0 [&>article]:h-full", index === 1 && "hidden sm:block", index === 2 && "hidden xl:block")}>
                    <WebsiteCard site={site} priority />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppPreview>
  );
}

export function SavedWebsitePreview() {
  const website = DEMO_WEBSITES[0];
  return (
    <AppPreview label="Saved website details showing Linear’s link, page preview, and note">
      <AppBar crumbs="Library / Linear" />
      <div className="grid gap-4 p-4 sm:p-5">
        <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <Favicon src={website.faviconUrl} domain={website.domain} />
          {website.domain}
        </div>
        <div><WebsiteDetailHeading website={website} as="h3" /></div>
        <WebsiteDetailPreview website={website} priority={false} />
        <div>
          <p className="mb-2 text-[13px] font-medium text-muted-foreground">Notes</p>
          <Textarea aria-label="Notes" readOnly value={website.notes ?? ""} className="min-h-24 resize-none text-[14px] leading-6" />
        </div>
      </div>
    </AppPreview>
  );
}

export function CollectionsPreview() {
  return (
    <AppPreview label="Trove’s Collections screen with folder previews for Design References and SaaS Products">
      <AppBar crumbs="Collections" />
      <div className="px-4 pb-5">
        <PageTitle title="Collections" as="h3" />
        <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3">
          {DEMO_COLLECTIONS.slice(0, 2).map((collection) => (
            <div key={collection.id} className="min-w-0 rounded-xl border bg-card p-1.5">
              <CollectionContents collection={collection} />
            </div>
          ))}
        </div>
      </div>
    </AppPreview>
  );
}

export function SearchPreview() {
  return (
    <AppPreview label="Trove search for pricing with matching saved pages and notes">
      <AppBar crumbs="Search" />
      <div className="px-4 pb-5">
        <PageTitle title="Search" as="h3" />
        <div className="mt-4"><SearchQueryField query={DEMO_SEARCH_QUERY} /></div>
        <div className="mt-5"><SearchResults query={DEMO_SEARCH_QUERY} hits={DEMO_SEARCH_RESULTS.slice(0, 2)} /></div>
      </div>
    </AppPreview>
  );
}
