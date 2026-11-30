import { Suspense } from "react";
import { and, eq, sql } from "drizzle-orm";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app/app-sidebar";
import { AppUiProvider } from "@/components/app/app-ui";
import { WebsitePanelProvider } from "@/components/library/website-panel";
import { withUser } from "@/db";
import { websites } from "@/db/schema/app";
import { listCollections } from "@/server/library";
import { requireUser } from "@/server/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const { collections, total } = await withUser(user.id, async (tx) => {
    // Sequential on purpose: queries inside one transaction share a single connection.
    const cols = await listCollections(tx, user.id);
    const [counts] = await tx.select({ total: sql<number>`count(*)::int` }).from(websites).where(and(eq(websites.userId, user.id)));
    return { collections: cols, total: counts.total };
  });
  const lite = collections.map((c) => ({ id: c.id, name: c.name, color: c.color, count: Number(c.count) }));

  return (
    <Suspense>
      <AppUiProvider collections={lite}>
        <WebsitePanelProvider>
          <SidebarProvider>
            <AppSidebar user={{ name: user.name, email: user.email }} collections={lite} total={total} />
            <SidebarInset className="min-w-0">{children}</SidebarInset>
          </SidebarProvider>
        </WebsitePanelProvider>
      </AppUiProvider>
    </Suspense>
  );
}
