"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const params = useSearchParams();
  // Present when an AI client (Claude, ChatGPT...) sent the user here to authorize a connection.
  const oauthFlow = params.has("sig") || params.has("client_id");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const onSubmit = (form: FormData) =>
    start(async () => {
      setError(null);
      const email = String(form.get("email") ?? "").trim();
      const password = String(form.get("password") ?? "");
      const res =
        mode === "sign-in"
          ? await authClient.signIn.email({ email, password })
          : await authClient.signUp.email({ email, password, name: String(form.get("name") ?? "").trim() || email.split("@")[0] });
      if (res.error) {
        setError(res.error.message ?? "Something went wrong. Please try again.");
        return;
      }
      if (oauthFlow) {
        // Sign-in continues the authorization automatically; sign-up needs an explicit nudge.
        if (mode === "sign-up") await authClient.oauth2.continue({ created: true });
        return;
      }
      const next = params.get("next");
      router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/app");
      router.refresh();
    });

  const other = mode === "sign-in" ? "/sign-up" : "/sign-in";
  const qs = params.toString();

  return (
    <div className="w-full max-w-[380px] rounded-2xl border bg-card/95 p-7 shadow-[0_24px_64px_-32px_oklch(0.2_0.02_50/0.35)]">
      <h1 className="text-[26px] font-medium leading-tight tracking-[-0.03em]">
        {mode === "sign-in" ? "Welcome back" : "Create your library"}
      </h1>
      <p className="mt-1.5 text-[14px] text-muted-foreground">
        {oauthFlow
          ? "Sign in to connect your library to your AI assistant."
          : mode === "sign-in"
            ? "Sign in to your Trove."
            : "Free while in early access. No card needed."}
      </p>
      <form action={onSubmit} className="mt-6 grid gap-4">
        {mode === "sign-up" && (
          <div className="grid gap-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" autoComplete="name" className="h-10" />
          </div>
        )}
        <div className="grid gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required autoComplete="email" className="h-10" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
            className="h-10"
          />
          {mode === "sign-up" && <p className="text-[12px] text-muted-foreground">At least 8 characters.</p>}
        </div>
        {error && (
          <p role="alert" className="text-[13px] text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" disabled={pending} className="mt-1 h-10">
          {pending ? "One moment…" : mode === "sign-in" ? "Sign in" : "Create account"}
        </Button>
      </form>
      <p className="mt-6 text-center text-[13px] text-muted-foreground">
        {mode === "sign-in" ? "New to Trove? " : "Already have an account? "}
        <Link href={`${other}${qs ? `?${qs}` : ""}`} className="font-medium text-foreground underline-offset-4 hover:underline">
          {mode === "sign-in" ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </div>
  );
}
