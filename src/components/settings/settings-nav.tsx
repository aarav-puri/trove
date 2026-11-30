"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/app/settings/appearance", label: "Appearance" },
  { href: "/app/settings/account", label: "Account" },
];

export function SettingsNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Profile" className="-mx-1 flex gap-1 overflow-x-auto md:sticky md:top-20 md:mx-0 md:flex-col md:self-start">
      {ITEMS.map((i) => {
        const active = pathname === i.href;
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-lg px-3 py-1.5 text-[13.5px] transition-colors",
              active ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function SettingsHeader({ title, description }: { title: string; description?: React.ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="text-[28px] font-medium leading-tight tracking-[-0.03em]">{title}</h1>
      {description && <p className="mt-2 max-w-2xl text-[14.5px] leading-6 text-muted-foreground">{description}</p>}
    </div>
  );
}

export function SettingsCard({ title, description, children, className }: { title?: string; description?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("min-w-0 rounded-xl border bg-card", className)}>
      {(title || description) && (
        <div className="border-b border-dashed px-5 py-4">
          {title && <h2 className="text-[15px] font-medium tracking-[-0.01em]">{title}</h2>}
          {description && <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{description}</p>}
        </div>
      )}
      <div className="min-w-0 px-5 py-4">{children}</div>
    </section>
  );
}
