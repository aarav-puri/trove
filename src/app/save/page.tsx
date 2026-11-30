import { redirect } from "next/navigation";
import { withUser } from "@/db";
import { listCollections } from "@/server/library";
import { getSession } from "@/server/session";
import { SaveForm } from "@/components/library/save-form";
import { Logo } from "@/components/brand/logo";

export const metadata = { title: "Save to Trove" };

/** Opened by the bookmarklet in a small popup window. */
export default async function SavePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const session = await getSession();
  if (!session) {
    const next = `/save?${new URLSearchParams(sp as Record<string, string>).toString()}`;
    redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  }
  const cols = await withUser(session.user.id, (tx) => listCollections(tx, session.user.id));
  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col px-5 py-6">
      <Logo />
      <SaveForm url={sp.url ?? ""} title={sp.title ?? ""} collections={cols.map((c) => ({ id: c.id, name: c.name, color: c.color }))} />
    </main>
  );
}
