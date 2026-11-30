import Link from "next/link";
import { eq, sql } from "drizzle-orm";
import { ArrowRight } from "lucide-react";
import { withUser } from "@/db";
import { preferences, websites } from "@/db/schema/app";
import { listCollections, listWebsites } from "@/server/library";
import { requireUser } from "@/server/session";
import { PageTitle, SectionHeading, TopBar } from "@/components/app/page-header";
import { LibraryToolbar } from "@/components/library/library-toolbar";
import { DemoBanner, EmptyLibrary, NoResults, WebsiteCollection } from "@/components/library/library-states";
import { CollectionTile } from "@/components/library/collection-tile";

export const metadata = { title: "Library" };

export default async function LibraryPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const filtered = !!(sp.collection || (sp.sort && sp.sort !== "newest"));
  const sort = (sp.sort as "newest" | "oldest" | "title") ?? "newest";

  const data = await withUser(user.id, async (tx) => {
    const [prefs] = await tx.select().from(preferences).where(eq(preferences.userId, user.id));
    const [{ demo }] = await tx
      .select({ demo: sql<number>`count(*) filter (where ${websites.isDemo})::int` })
      .from(websites)
      .where(eq(websites.userId, user.id));
    const all = await listWebsites(tx, user.id, { collectionId: sp.collection, sort });
    const cols = await listCollections(tx, user.id);
    return { prefs, demo, all, cols };
  });

  const view = (sp.view as "grid" | "list") ?? data.prefs?.defaultView ?? "grid";
  const lite = data.cols.map((c) => ({ id: c.id, name: c.name, color: c.color }));
  const empty = !filtered && data.all.length === 0;

  return (
    <>
      <TopBar crumbs={<span className="font-medium text-foreground">Library</span>} />
      <div className="mx-auto w-full max-w-[1400px] px-4 pb-24 md:px-8">
        <PageTitle title="Library" />

        {empty ? (
          <EmptyLibrary />
        ) : (
          <div className="mt-6 grid gap-14">
            {data.demo > 0 && !filtered && <DemoBanner count={data.demo} />}

            {!filtered && (
              <section>
                <SectionHeading title="Recently saved" />
                <WebsiteCollection sites={data.all.slice(0, 4)} view="grid" priorityCount={4} draggable />
              </section>
            )}

            {!filtered && data.cols.length > 0 && (
              <section>
                <SectionHeading
                  title="Collections"
                  action={
                    <Link href="/app/collections" className="inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground">
                      All collections <ArrowRight className="size-3.5" />
                    </Link>
                  }
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {data.cols.slice(0, 4).map((c) => (
                    <CollectionTile key={c.id} c={c} acceptWebsiteDrops />
                  ))}
                </div>
              </section>
            )}

            <section>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[17px] font-medium tracking-[-0.015em]">{filtered ? "Results" : "Everything"}</h2>
                <LibraryToolbar view={view} collections={lite} />
              </div>
              {data.all.length === 0 ? <NoResults message="Nothing matches these filters yet." /> : <WebsiteCollection sites={data.all} view={view} draggable />}
            </section>
          </div>
        )}
      </div>
    </>
  );
}
