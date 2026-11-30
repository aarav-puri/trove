import Link from "next/link";
import { notFound } from "next/navigation";
import { getWebsiteDetailAction } from "@/server/actions";
import { TopBar } from "@/components/app/page-header";
import { WebsitePage } from "@/components/library/website-page";

export default async function WebsiteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getWebsiteDetailAction(id);
  if (!data) notFound();
  return (
    <>
      <TopBar
        crumbs={
          <>
            <Link href="/app" className="hover:text-foreground">
              Library
            </Link>
            <span>/</span>
            <span className="truncate font-medium text-foreground">{data.website.title}</span>
          </>
        }
      />
      <div className="px-4 pb-24 pt-6 md:px-8">
        <WebsitePage initial={data} />
      </div>
    </>
  );
}
