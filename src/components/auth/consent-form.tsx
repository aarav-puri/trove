"use client";

import { useState, useTransition } from "react";
import { Check, Lock, NotebookPen, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { authClient } from "@/lib/auth-client";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

export function ConsentForm({
  clientName,
  redirectHost,
  requested,
  user,
}: {
  clientName: string;
  redirectHost: string | null;
  requested: string[];
  user: { name: string; email: string };
}) {
  // Notes are never pre-selected, even when the client asks for them.
  const [notes, setNotes] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const wantsNotes = requested.includes("notes:read");
  const offline = requested.includes("offline_access");

  const respond = (accept: boolean) =>
    start(async () => {
      setError(null);
      const scope = requested.filter((s) => s !== "notes:read" || notes);
      if (!scope.includes("library:read")) scope.push("library:read");
      const res = await authClient.oauth2.consent({ accept, scope: scope.join(" ") });
      if (res.error) setError(res.error.message ?? "Something went wrong.");
    });

  return (
    <div className="w-full max-w-[420px] rounded-2xl border bg-card/95 p-7 shadow-[0_24px_64px_-32px_oklch(0.2_0.02_50/0.35)]">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl border bg-muted text-base font-semibold">{clientName.slice(0, 1).toUpperCase()}</span>
        <span className="flex gap-1 text-muted-foreground" aria-hidden>
          <span className="size-1 rounded-full bg-current" />
          <span className="size-1 rounded-full bg-current" />
          <span className="size-1 rounded-full bg-current" />
        </span>
        <LogoMark className="size-11" />
      </div>
      <h1 className="mt-5 text-[24px] font-medium leading-tight tracking-[-0.03em]">Connect {clientName} to your library</h1>
      <p className="mt-1.5 text-[13.5px] leading-5 text-muted-foreground">
        Signed in as {user.email}.{redirectHost ? ` You'll return to ${redirectHost}.` : ""}
      </p>

      <ul className="mt-6 grid gap-3 text-[13.5px]">
        <li className="flex gap-3">
          <Lock className="mt-0.5 size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
          <span>
            <b className="font-medium">Search and view your saved websites</b>
            <span className="block text-muted-foreground">Titles, descriptions, screenshots and collections.</span>
          </span>
        </li>
        {wantsNotes && (
          <li>
            <label className={cn("flex cursor-pointer gap-3 rounded-lg border p-3 transition-colors", notes ? "border-ember/40 bg-ember-soft/30" : "border-dashed")}>
              <Checkbox checked={notes} onCheckedChange={(v) => setNotes(!!v)} className="mt-0.5" />
              <span>
                <b className="flex items-center gap-1.5 font-medium">
                  <NotebookPen className="size-3.5" /> Also read my private notes
                </b>
                <span className="block text-muted-foreground">Optional. Leave unticked to keep notes private.</span>
              </span>
            </label>
          </li>
        )}
        {offline && (
          <li className="flex gap-3">
            <RefreshCw className="mt-0.5 size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
            <span>
              <b className="font-medium">Stay connected</b>
              <span className="block text-muted-foreground">Until you disconnect it in Settings → MCP.</span>
            </span>
          </li>
        )}
        <li className="flex gap-3">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
          <span>
            <b className="font-medium">It can&apos;t</b>
            <span className="block text-muted-foreground">see your browsing history, change or delete anything, or read other accounts.</span>
          </span>
        </li>
      </ul>

      {error && (
        <p role="alert" className="mt-4 text-[13px] text-destructive">
          {error}
        </p>
      )}
      <div className="mt-7 grid grid-cols-2 gap-2">
        <Button variant="outline" className="h-10" disabled={pending} onClick={() => respond(false)}>
          Cancel
        </Button>
        <Button className="h-10" disabled={pending} onClick={() => respond(true)}>
          <Check className="size-4" /> Allow access
        </Button>
      </div>
    </div>
  );
}
