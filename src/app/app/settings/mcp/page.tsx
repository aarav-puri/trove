import { requireUser } from "@/server/session";
import { listOAuthConnections, listTokens, recentActivity } from "@/server/connections";
import { MCP_RESOURCE } from "@/lib/config";
import { relativeTime } from "@/lib/format";
import { SettingsCard, SettingsHeader } from "@/components/settings/settings-nav";
import { ClientSetup, ConnectedApps, CopyField, TokenList } from "@/components/settings/connections";

export const metadata = { title: "MCP" };

export default async function ConnectionsPage() {
  const user = await requireUser();
  const [apps, tokens, activity] = await Promise.all([listOAuthConnections(user.id), listTokens(user.id), recentActivity(user.id)]);
  const activeTokens = tokens.filter((token) => !token.revokedAt);

  return (
    <>
      <SettingsHeader title="MCP" />
      <div className="grid gap-6">
        <SettingsCard title="Connect an assistant">
          <div className="grid grid-cols-1 gap-4">
            <CopyField label="Server URL" value={MCP_RESOURCE} />
            <ClientSetup endpoint={MCP_RESOURCE} />
          </div>
        </SettingsCard>

        <SettingsCard title="Connected assistants">
          <ConnectedApps apps={apps} />
          {activeTokens.length > 0 && (
            <div className="mt-4 border-t pt-4">
              <h3 className="mb-2 text-[13.5px] font-medium">Access tokens</h3>
              <TokenList tokens={activeTokens} />
            </div>
          )}
        </SettingsCard>

        {activity.length > 0 && (
          <SettingsCard>
            <details>
              <summary className="cursor-pointer text-[14px] font-medium">Recent activity</summary>
              <ul className="mt-2 divide-y">
                {activity.map((a) => (
                  <li key={a.id} className="flex items-center gap-3 py-2.5 text-[13px]">
                    <span className="w-24 shrink-0 truncate font-medium sm:w-32">{a.sourceName}</span>
                    <code className="min-w-0 truncate font-mono text-[12px] text-muted-foreground">{a.tool}</code>
                    <span className="hidden min-w-0 flex-1 truncate text-muted-foreground sm:block">{a.detail ? `“${a.detail}”` : ""}</span>
                    <span className="tabular ml-auto shrink-0 text-[12px] text-muted-foreground">{relativeTime(a.createdAt)}</span>
                  </li>
                ))}
              </ul>
            </details>
          </SettingsCard>
        )}
      </div>
    </>
  );
}
