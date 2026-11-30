import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { adminDb } from "@/db";
import { oauthClient } from "@/db/schema/auth";
import { getSession } from "@/server/session";
import { ConsentForm } from "@/components/auth/consent-form";

export const metadata = { title: "Connect your library" };

export default async function ConsentPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const session = await getSession();
  if (!session) redirect(`/sign-in?${new URLSearchParams(sp as Record<string, string>)}`);
  const db = await adminDb();
  const [client] = sp.client_id
    ? await db.select({ name: oauthClient.name, uri: oauthClient.uri, redirectUris: oauthClient.redirectUris }).from(oauthClient).where(eq(oauthClient.clientId, sp.client_id))
    : [];
  const requested = (sp.scope ?? "").split(" ").filter(Boolean);
  const redirectHost = (() => {
    try {
      return client?.redirectUris?.[0] ? new URL(client.redirectUris[0]).host : null;
    } catch {
      return null;
    }
  })();
  return <ConsentForm clientName={client?.name ?? "An AI assistant"} redirectHost={redirectHost} requested={requested} user={{ name: session.user.name, email: session.user.email }} />;
}
