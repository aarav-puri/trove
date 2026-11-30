import { eq } from "drizzle-orm";
import { withUser } from "@/db";
import { preferences } from "@/db/schema/app";
import { requireUser } from "@/server/session";
import { SettingsCard, SettingsHeader } from "@/components/settings/settings-nav";
import { ThemePicker } from "@/components/settings/account-forms";

export const metadata = { title: "Appearance" };

export default async function AppearancePage() {
  const user = await requireUser();
  const [prefs] = await withUser(user.id, (tx) => tx.select().from(preferences).where(eq(preferences.userId, user.id)));
  return (
    <>
      <SettingsHeader title="Appearance" description="Choose how Trove looks on this device." />
      <SettingsCard>
        <ThemePicker defaultView={prefs?.defaultView ?? "grid"} />
      </SettingsCard>
    </>
  );
}
