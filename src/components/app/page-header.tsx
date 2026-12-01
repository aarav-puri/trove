"use client";

import { Plus } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { useAppUi } from "./app-ui";

/** Slim sticky bar at the top of every app page. */
export function TopBar({ crumbs, children }: { crumbs: React.ReactNode; children?: React.ReactNode }) {
  const { openQuickAdd } = useAppUi();
  return (
    <AppBar crumbs={crumbs} leading={<SidebarTrigger className="-ml-1 md:hidden" />}>
      {children}
      <Button size="sm" onClick={() => openQuickAdd()} className="h-8 gap-1.5 px-3">
        <Plus className="size-3.5" strokeWidth={2.25} />
        <span className="hidden sm:inline">Save website</span>
      </Button>
    </AppBar>
  );
}

export function AppBar({ crumbs, leading, children }: { crumbs: React.ReactNode; leading?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="sticky top-0 z-20 flex h-12 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur-md supports-[backdrop-filter]:bg-background/70 md:rounded-t-xl md:px-5">
      {leading}
      <div className="flex min-w-0 items-center gap-1.5 text-[13px] text-muted-foreground">{crumbs}</div>
      <div className="ml-auto flex items-center gap-1.5">{children}</div>
    </div>
  );
}

export function PageTitle({ title, description, children, as: Heading = "h1" }: { title: React.ReactNode; description?: React.ReactNode; children?: React.ReactNode; as?: "h1" | "h2" | "h3" }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-2 pt-8 md:pt-12">
      <div className="min-w-0">
        <Heading className="text-[32px] font-medium leading-[1.05] tracking-[-0.035em] md:text-[40px]">{title}</Heading>
        {description && <p className="mt-2 max-w-xl text-[15px] leading-6 text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  );
}

export function SectionHeading({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h2 className="text-[17px] font-medium tracking-[-0.015em]">{title}</h2>
      {action}
    </div>
  );
}
