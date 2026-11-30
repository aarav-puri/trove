import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { withUser } from "@/db";
import { collections, preferences } from "@/db/schema/app";
import { listCollections, listWebsites } from "@/server/library";
import { requireUser } from "@/server/session";
import { PageTitle, TopBar } from "@/components/app/page-header";
import { CollectionActions } from "@/components/library/collection-forms";
import { LibraryToolbar } from "@/components/library/library-toolbar";
import { NoResults, WebsiteCollection } from "@/components/library/library-states";
import { AddToCollectionButton } from "@/components/library/add-to-collection";
import { CollectionIcon } from "@/components/ui/glass-folder-cards";
import { pluralize } from "@/lib/format";

export default async function CollectionPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const data = await withUser(user.id, async (tx) => {
    const [col] = await tx.select().from(collections).where(and(eq(collections.id, id), eq(collections.userId, user.id)));
    if (!col) return null;
    const [prefs] = await tx.select().from(preferences).where(eq(preferences.userId, user.id));
    const sites = await listWebsites(tx, user.id, { collectionId: id, sort: (sp.sort as "newest") ?? "newest" });
    const all = await listCollections(tx, user.id);
    return { col, prefs, sites, all };
  });
  if (!data) notFound();
  const view = (sp.view as "grid" | "list") ?? data.prefs?.defaultView ?? "grid";
  return (
    <>
      <TopBar
        crumbs={
          <>
            <Link href="/app/collections" className="hover:text-foreground">
              Collections
            </Link>
            <span>/</span>
            <span className="truncate font-medium text-foreground">{data.col.name}</span>
          </>
        }
      />
      <div className="mx-auto w-full max-w-[1400px] px-4 pb-24 md:px-8">
        <PageTitle
          title={
            <span className="flex items-center gap-3">
              <CollectionIcon color={data.col.color} className="size-4" />
              {data.col.name}
            </span>
          }
          description={data.col.description ?? pluralize(data.sites.length, "website")}
        >
          <div className="flex gap-2">
            <AddToCollectionButton collectionId={data.col.id} />
            <CollectionActions collection={{ id: data.col.id, name: data.col.name, description: data.col.description, color: data.col.color }} />
          </div>
        </PageTitle>
        <div className="mb-4 mt-8 flex flex-wrap items-center justify-between gap-3">
          <p className="tabular text-[13px] text-muted-foreground">{pluralize(data.sites.length, "website")}</p>
          <LibraryToolbar view={view} collections={data.all.map((c) => ({ id: c.id, name: c.name, color: c.color }))} showCollectionFilter={false} />
        </div>
        {data.sites.length === 0 ? <NoResults message="Nothing in this collection yet. Save a website here or move one in from its details panel." /> : <WebsiteCollection sites={data.sites} view={view} />}
      </div>
    </>
  );
}
