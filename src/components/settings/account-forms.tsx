"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { authClient } from "@/lib/auth-client";
import { setPreferenceAction } from "@/server/actions";
import { cn } from "@/lib/utils";

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const [value, setValue] = useState(name);
  const [pending, start] = useTransition();
  return (
    <form
      className="grid max-w-md gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await authClient.updateUser({ name: value.trim() });
          if (res.error) toast.error(res.error.message ?? "Couldn't save");
          else {
            toast.success("Profile updated");
            router.refresh();
          }
        });
      }}
    >
      <div className="grid gap-1.5">
        <Label htmlFor="name">Name</Label>
        <Input id="name" value={value} onChange={(e) => setValue(e.target.value)} className="h-10" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" value={email} disabled className="h-10" />
      </div>
      <Button type="submit" disabled={pending || value.trim() === name || !value.trim()} className="justify-self-start">
        Save changes
      </Button>
    </form>
  );
}

export function ThemePicker({ defaultView }: { defaultView: "grid" | "list" }) {
  const { theme, setTheme } = useTheme();
  const [view, setView] = useState(defaultView);
  const options = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor },
  ];
  return (
    <div className="grid gap-8">
      <fieldset>
        <legend className="mb-3 text-[14px] font-medium">Theme</legend>
        <div className="grid max-w-lg grid-cols-3 gap-3">
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={theme === o.value}
              onClick={() => setTheme(o.value)}
              className={cn(
                "flex flex-col items-start gap-3 rounded-xl border p-3 text-left transition-colors",
                theme === o.value ? "border-foreground/40 ring-2 ring-foreground/10" : "hover:border-foreground/20",
              )}
            >
              <span
                className={cn(
                  "flex h-16 w-full items-end gap-1 rounded-lg border p-2",
                  o.value === "dark" ? "bg-[#151514]" : o.value === "light" ? "bg-[#fafaf7]" : "bg-[linear-gradient(90deg,#fafaf7_50%,#151514_50%)]",
                )}
              >
                <span className="h-6 w-1/3 rounded bg-[#e2683a]/80" />
                <span className="h-9 w-1/3 rounded bg-neutral-400/50" />
              </span>
              <span className="flex items-center gap-1.5 text-[13px]">
                <o.icon className="size-3.5" /> {o.label}
              </span>
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-3 text-[14px] font-medium">Default library layout</legend>
        <div className="flex gap-2">
          {(["grid", "list"] as const).map((v) => (
            <Button
              key={v}
              variant={view === v ? "secondary" : "outline"}
              aria-pressed={view === v}
              onClick={async () => {
                setView(v);
                await setPreferenceAction({ defaultView: v });
                toast.success(`Library opens in ${v} view`);
              }}
            >
              {v === "grid" ? "Grid" : "List"}
            </Button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

export function PasswordForm() {
  const [pending, start] = useTransition();
  return (
    <form
      className="grid max-w-md gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        start(async () => {
          const res = await authClient.changePassword({
            currentPassword: String(data.get("current")),
            newPassword: String(data.get("next")),
            revokeOtherSessions: true,
          });
          if (res.error) toast.error(res.error.message ?? "Couldn't change password");
          else {
            toast.success("Password changed. Other devices were signed out.");
            form.reset();
          }
        });
      }}
    >
      <div className="grid gap-1.5">
        <Label htmlFor="current">Current password</Label>
        <Input id="current" name="current" type="password" autoComplete="current-password" required className="h-10" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="next">New password</Label>
        <Input id="next" name="next" type="password" autoComplete="new-password" minLength={8} required className="h-10" />
      </div>
      <Button type="submit" disabled={pending} className="justify-self-start">
        Change password
      </Button>
    </form>
  );
}

export function SignOutEverywhere() {
  const router = useRouter();
  return (
    <Button
      variant="outline"
      onClick={async () => {
        await authClient.revokeOtherSessions();
        toast.success("Signed out of every other device");
        router.refresh();
      }}
    >
      Sign out other devices
    </Button>
  );
}

export function DeleteAccount() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [pending, start] = useTransition();
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="destructive" />}>Delete account</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete your account?</AlertDialogTitle>
          <AlertDialogDescription>
            Your library, notes, collections, tokens and MCP connections are permanently deleted. This can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Input type="password" placeholder="Confirm with your password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={!password || pending}
            onClick={(e) => {
              e.preventDefault();
              start(async () => {
                const res = await authClient.deleteUser({ password });
                if (res.error) return void toast.error(res.error.message ?? "Couldn't delete the account");
                router.push("/");
              });
            }}
          >
            Delete everything
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
