"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Copy, KeyRound, Lock, NotebookPen, ShieldCheck, Unplug } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { createTokenAction, disconnectClientAction, revokeTokenAction } from "@/server/actions";
import { relativeTime, shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TokenScope } from "@/db/schema/app";

export function CopyField({ value, label, secret }: { value: string; label?: string; secret?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-lg border bg-muted/50 py-1 pl-3 pr-1">
      {label && <span className="shrink-0 text-[12px] text-muted-foreground">{label}</span>}
      <code className={cn("min-w-0 flex-1 truncate font-mono text-[12.5px]", secret && "select-all")}>{value}</code>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={label ? `Copy ${label.toLowerCase()}` : "Copy token"}
        onClick={() => {
          void navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </Button>
    </div>
  );
}

function Snippet({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="relative mt-2 min-w-0">
      <pre className="overflow-x-auto rounded-lg border bg-muted/50 p-3 pr-12 font-mono text-[12px] leading-5">{code}</pre>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Copy snippet"
        className="absolute right-1.5 top-1.5"
        onClick={() => {
          void navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </Button>
    </div>
  );
}

export function ClientSetup({ endpoint }: { endpoint: string }) {
  const [token, setToken] = useState<string | null>(null);
  const tokenOrPlaceholder = token ?? "<your token>";
  return (
    <Tabs defaultValue="claude-code" className="min-w-0 gap-0">
      <TabsList className="mb-3 h-9 max-w-full justify-start overflow-x-auto">
        <TabsTrigger value="claude-code">Claude Code</TabsTrigger>
        <TabsTrigger value="codex">Codex</TabsTrigger>
        <TabsTrigger value="antigravity">Antigravity</TabsTrigger>
      </TabsList>

      <TabsContent value="claude-code">
        <div className="grid grid-cols-1 gap-3">
          <p className="text-[13.5px]">Create a token and run this command.</p>
          <TokenCreator clientName="Claude Code" onCreated={setToken} />
          <Snippet code={`claude mcp add --transport http trove ${endpoint} \\\n  --header "Authorization: Bearer ${tokenOrPlaceholder}"`} />
        </div>
      </TabsContent>

      <TabsContent value="codex">
        <div className="grid grid-cols-1 gap-3">
          <p className="text-[13.5px]">
            Create a token, add this to <code className="font-mono text-[12px]">~/.codex/config.toml</code>, and restart Codex.
          </p>
          <TokenCreator clientName="Codex" onCreated={setToken} />
          <Snippet code={`[mcp_servers.trove]\nurl = ${JSON.stringify(endpoint)}\nhttp_headers = { Authorization = ${JSON.stringify(`Bearer ${tokenOrPlaceholder}`)} }`} />
        </div>
      </TabsContent>

      <TabsContent value="antigravity">
        <div className="grid grid-cols-1 gap-3">
          <p className="text-[13.5px]">Create a token and run this command. Open <code className="font-mono text-[12px]">/mcp</code> in Antigravity to check the connection.</p>
          <TokenCreator clientName="Antigravity" onCreated={setToken} />
          <Snippet code={`agy mcp add --type http \\\n  --header "Authorization: Bearer ${tokenOrPlaceholder}" \\\n  trove ${endpoint}`} />
        </div>
      </TabsContent>
    </Tabs>
  );
}

function TokenCreator({ clientName, onCreated }: { clientName: string; onCreated: (token: string) => void }) {
  const router = useRouter();
  const [name, setName] = useState(clientName);
  const [notes, setNotes] = useState(false);
  const [write, setWrite] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (token) {
    return (
      <div className="grid gap-2 rounded-lg border border-ember/30 bg-ember-soft/30 p-3">
        <p className="text-[12.5px] font-medium">Copy this token now. It won&apos;t be shown again.</p>
        <CopyField value={token} secret />
        <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => setToken(null)}>
          Done
        </Button>
      </div>
    );
  }
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const scopes: TokenScope[] = ["library:read", ...(notes ? (["notes:read"] as const) : []), ...(write ? (["library:write"] as const) : [])];
          const res = await createTokenAction(name || "Untitled token", scopes);
          if (!res.ok) return void toast.error(res.error);
          setToken(res.data.token);
          onCreated(res.data.token);
          router.refresh();
        });
      }}
    >
      <div className="flex gap-2">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Token name, e.g. Cursor" aria-label="Token name" className="h-9 min-w-0" />
        <Button type="submit" disabled={pending} className="h-9 shrink-0">
          <KeyRound className="size-3.5" /> Create token
        </Button>
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13px]">
        <span className="inline-flex items-center gap-2 text-muted-foreground">
          <Checkbox checked disabled aria-label="Read library (always on)" /> Read library
        </span>
        <Label className="inline-flex items-center gap-2 font-normal">
          <Checkbox checked={notes} onCheckedChange={(v) => setNotes(!!v)} /> Read private notes
        </Label>
        <Label className="inline-flex items-center gap-2 font-normal">
          <Checkbox checked={write} onCheckedChange={(v) => setWrite(!!v)} /> Save new websites
        </Label>
      </div>
    </form>
  );
}

const SCOPE_LABEL: Record<string, string> = {
  "library:read": "Read library",
  "notes:read": "Read notes",
  "library:write": "Save websites",
  openid: "",
  profile: "",
  email: "",
  offline_access: "Stay connected",
};

export function ScopeBadges({ scopes }: { scopes: string[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {scopes
        .filter((s) => SCOPE_LABEL[s] !== "")
        .map((s) => (
          <span
            key={s}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2 py-px text-[11px]",
              s === "notes:read" || s === "library:write" ? "border-ember/30 text-foreground" : "text-muted-foreground",
            )}
          >
            {s === "notes:read" ? <NotebookPen className="size-3" /> : s === "library:read" ? <Lock className="size-3" /> : null}
            {SCOPE_LABEL[s] ?? s}
          </span>
        ))}
    </div>
  );
}

export function ConnectedApps({
  apps,
}: {
  apps: { clientId: string; name: string | null; uri: string | null; scopes: string[]; grantedAt: Date | null; lastUsedAt: Date | null; calls: number }[];
}) {
  if (apps.length === 0) {
    return <p className="text-[13.5px] text-muted-foreground">No assistants connected.</p>;
  }
  return (
    <ul className="-my-2 divide-y">
      {apps.map((a) => (
        <li key={a.clientId} className="flex flex-wrap items-center gap-4 py-3.5">
          <span className="flex size-9 items-center justify-center rounded-lg border bg-muted text-[13px] font-semibold">{(a.name ?? "?").slice(0, 1).toUpperCase()}</span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 text-[14px] font-medium">
              {a.name ?? "Unnamed client"}
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-1.5 py-px text-[10.5px] font-medium text-emerald-700 dark:text-emerald-400">
                <span className="size-1.5 rounded-full bg-current" /> Connected
              </span>
            </p>
            <p className="tabular mt-0.5 text-[12px] text-muted-foreground">
              Connected {a.grantedAt ? shortDate(a.grantedAt) : "recently"} · {a.calls ? `${a.calls} tool ${a.calls === 1 ? "call" : "calls"}, last ${relativeTime(a.lastUsedAt)}` : "not used yet"}
            </p>
            <div className="mt-1.5">
              <ScopeBadges scopes={a.scopes} />
            </div>
          </div>
          <DisconnectButton clientId={a.clientId} name={a.name ?? "this client"} />
        </li>
      ))}
    </ul>
  );
}

function DisconnectButton({ clientId, name }: { clientId: string; name: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="outline" size="sm" disabled={pending} />}>
        <Unplug className="size-3.5" /> Disconnect
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Disconnect {name}?</AlertDialogTitle>
          <AlertDialogDescription>Its access is revoked immediately. You can connect it again any time.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() =>
              start(async () => {
                await disconnectClientAction(clientId);
                toast.success(`${name} disconnected`);
                router.refresh();
              })
            }
          >
            Disconnect
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function TokenList({
  tokens,
}: {
  tokens: { id: string; name: string; prefix: string; scopes: string[]; lastUsedAt: Date | null; createdAt: Date }[];
}) {
  const router = useRouter();
  const [, start] = useTransition();
  return (
    <ul className="-my-2 divide-y">
      {tokens.map((t) => (
        <li key={t.id} className="flex flex-wrap items-center gap-4 py-3">
          <KeyRound className="size-4 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-medium">{t.name}</p>
            <p className="tabular text-[12px] text-muted-foreground">
              <code className="font-mono">{t.prefix}…</code> · created {shortDate(t.createdAt)} · {t.lastUsedAt ? `used ${relativeTime(t.lastUsedAt)}` : "never used"}
            </p>
            <div className="mt-1.5">
              <ScopeBadges scopes={t.scopes} />
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              start(async () => {
                await revokeTokenAction(t.id);
                toast.success("Token revoked");
                router.refresh();
              })
            }
          >
            Revoke
          </Button>
        </li>
      ))}
    </ul>
  );
}

export function PermissionList() {
  const rows = [
    { icon: ShieldCheck, title: "Only what you saved", body: "Assistants see the websites, notes and collections in Trove. Never your browser history, tabs or other accounts." },
    { icon: Lock, title: "Read-only by default", body: "Connections can search and read. Saving new websites needs a token you create with that permission." },
    { icon: NotebookPen, title: "Notes are opt-in", body: "Private notes are hidden unless you allow them on the consent screen or token." },
    { icon: Unplug, title: "Revocable any time", body: "Disconnect an assistant or revoke a token and access ends on its next request." },
  ];
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {rows.map((r) => (
        <div key={r.title} className="flex gap-3">
          <r.icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
          <div>
            <p className="text-[13.5px] font-medium">{r.title}</p>
            <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">{r.body}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
