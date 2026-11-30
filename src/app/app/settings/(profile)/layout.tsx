import { TopBar } from "@/components/app/page-header";
import { SettingsNav } from "@/components/settings/settings-nav";

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TopBar crumbs={<span className="font-medium text-foreground">Profile</span>} />
      <div className="mx-auto grid w-full min-w-0 max-w-[1100px] grid-cols-1 gap-8 px-4 pb-24 pt-8 md:grid-cols-[200px_minmax(0,1fr)] md:px-8 md:pt-12">
        <SettingsNav />
        <div className="min-w-0">{children}</div>
      </div>
    </>
  );
}
