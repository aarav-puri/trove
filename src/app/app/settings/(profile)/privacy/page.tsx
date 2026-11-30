import { and, eq, sql } from "drizzle-orm";
import { withUser } from "@/db";
import { websites } from "@/db/schema/app";
import { requireUser } from "@/server/session";
import { SettingsCard, SettingsHeader } from "@/components/settings/settings-nav";
import { PermissionList } from "@/components/settings/connections";
import { DemoBanner } from "@/components/library/library-states";

export const metadata = { title: "Privacy & security" };

export default async function PrivacyPage() {
  const user = await requireUser();
  const [{ demo }] = await withUser(user.id, (tx) =>
    tx.select({ demo: sql<number>`count(*)::int` }).from(websites).where(and(eq(websites.userId, user.id), eq(websites.isDemo, true))),
  );
  const facts = [
    ["Isolation", "Every library table is protected by Postgres row-level security. Queries run as a restricted role scoped to your account."],
    ["What's saved", "The website's address, title, description, icon and a screenshot, plus your notes and collection. Nothing else from the page is kept."],
    ["Fetching pages", "When you save a link, this server opens that one public page to read its details. Private network addresses are blocked."],
    ["Screenshots", "Previews are captured by a headless browser on this server and served only to you."],
    ["Tokens", "Access tokens are stored as SHA-256 hashes. OAuth access tokens expire and are checked against your consent on every request."],
  ];
  return (
    <>
      <SettingsHeader title="Privacy & security" description="What Trove stores, what it shares, and with whom." />
      <div className="grid gap-6">
        <SettingsCard title="Connected assistants">
          <PermissionList />
        </SettingsCard>
        <SettingsCard title="How your data is handled">
          <dl className="grid gap-4">
            {facts.map(([k, v]) => (
              <div key={k} className="grid gap-1 sm:grid-cols-[140px_1fr] sm:gap-4">
                <dt className="text-[13.5px] font-medium">{k}</dt>
                <dd className="text-[13.5px] leading-6 text-muted-foreground">{v}</dd>
              </div>
            ))}
          </dl>
        </SettingsCard>
        {demo > 0 && (
          <SettingsCard title="Sample data">
            <DemoBanner count={demo} />
          </SettingsCard>
        )}
      </div>
    </>
  );
}
