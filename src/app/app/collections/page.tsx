import { withUser } from "@/db";
import { listCollections } from "@/server/library";
import { requireUser } from "@/server/session";
import { PageTitle, TopBar } from "@/components/app/page-header";
import { CollectionTile } from "@/components/library/collection-tile";
import { NewCollectionButton, SortableGrid } from "@/components/library/collection-forms";
import { NoResults } from "@/components/library/library-states";

export const metadata = { title: "Collections" };

export default async function CollectionsPage() {
  const user = await requireUser();
  const cols = await withUser(user.id, (tx) => listCollections(tx, user.id));
  return (
    <>
      <TopBar crumbs={<span className="font-medium text-foreground">Collections</span>} />
      <div className="mx-auto w-full max-w-[1400px] px-4 pb-24 md:px-8">
        <PageTitle title="Collections" description="Group what you save by project, mood or purpose. Drag to reorder.">
          <NewCollectionButton />
        </PageTitle>
        <div className="mt-8">
          {cols.length === 0 ? (
            <NoResults message="No collections yet. Create one to start organizing." />
          ) : (
            <SortableGrid ids={cols.map((c) => c.id)}>
              {cols.map((c) => (
                <CollectionTile key={c.id} c={c} />
              ))}
            </SortableGrid>
          )}
        </div>
      </div>
    </>
  );
}
