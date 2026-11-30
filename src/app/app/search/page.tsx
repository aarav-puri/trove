import { withUser } from "@/db";
import { listCollections, searchWebsites } from "@/server/library";
import { requireUser } from "@/server/session";
import { PageTitle, TopBar } from "@/components/app/page-header";
import { SearchControls, SearchResults } from "@/components/library/search-view";

export const metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const { hits, cols } = await withUser(user.id, async (tx) => ({
    hits: q ? await searchWebsites(tx, user.id, q, { collectionId: sp.collection }) : [],
    cols: await listCollections(tx, user.id),
  }));

  return (
    <>
      <TopBar crumbs={<span className="font-medium text-foreground">Search</span>} />
      <div className="mx-auto w-full max-w-[1100px] px-4 pb-24 md:px-8">
        <PageTitle title="Search" description="Search titles, sites, descriptions and your notes." />
        <SearchControls initialQuery={q} collections={cols.map((c) => ({ id: c.id, name: c.name, color: c.color }))} />
        <div className="mt-8">
          <SearchResults query={q} hits={hits} />
        </div>
      </div>
    </>
  );
}
