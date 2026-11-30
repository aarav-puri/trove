import Link from "next/link";
import { requireUser } from "@/server/session";
import { SettingsCard, SettingsHeader } from "@/components/settings/settings-nav";
import { DeleteAccount, PasswordForm, ProfileForm, SignOutEverywhere } from "@/components/settings/account-forms";

export const metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <>
      <SettingsHeader title="Account" />
      <div className="grid gap-6">
        <SettingsCard title="Profile details">
          <ProfileForm name={user.name} email={user.email} />
        </SettingsCard>
        <SettingsCard title="Password">
          <PasswordForm />
        </SettingsCard>
        <SettingsCard title="Sessions" description="Signed in somewhere you don't recognise? End every session except this one.">
          <SignOutEverywhere />
        </SettingsCard>
        <SettingsCard title="Delete account" description="Permanently removes your library and everything connected to it.">
          <DeleteAccount />
        </SettingsCard>
        <Link href="/app/settings/privacy" className="justify-self-start text-sm text-muted-foreground underline-offset-4 hover:underline">
          Privacy &amp; security
        </Link>
      </div>
    </>
  );
}
