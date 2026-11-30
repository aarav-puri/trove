"use client";

import { useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { removeDemoAction } from "@/server/actions";
import { useAppUi } from "@/components/app/app-ui";
import { WebsiteCard, WebsiteRow } from "./website-card";
import type { WebsiteCard as Card } from "@/server/library";

export function DemoBanner({ count }: { count: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col items-start gap-x-4 gap-y-2 rounded-xl border border-dashed px-4 py-3 text-[13.5px] sm:flex-row sm:items-center">
      <span className="rounded-full bg-ember-soft px-2 py-0.5 text-[11.5px] font-medium text-foreground">Sample library</span>
      <p className="min-w-0 flex-1 text-muted-foreground">
        {count} sample sites are here so you can try search and collections. Remove them whenever you&apos;re ready.
      </p>
      <Button
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={() =>
          start(async () => {
            await removeDemoAction();
            toast.success("Sample websites removed");
            router.refresh();
          })
        }
      >
        <X className="size-3.5" /> Remove samples
      </Button>
    </div>
  );
}

export function EmptyLibrary() {
  const { openQuickAdd } = useAppUi();
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <Image src="/art/empty-library-amber.webp" alt="" width={640} height={480} className="h-auto w-full max-w-[320px]" priority />
      <h2 className="mt-6 text-2xl font-medium tracking-[-0.025em]">Start your library</h2>
      <Button onClick={() => openQuickAdd()} className="mt-6 h-10 px-4">
        <Plus className="size-4" /> Save your first website
      </Button>
    </div>
  );
}

export function NoResults({ message }: { message: string }) {
  return <div className="rounded-xl border border-dashed px-6 py-14 text-center text-[14px] text-muted-foreground">{message}</div>;
}

export function WebsiteCollection({ sites, view, priorityCount = 0, draggable }: { sites: Card[]; view: "grid" | "list"; priorityCount?: number; draggable?: boolean }) {
  if (view === "list") {
    return (
      <div className="overflow-hidden rounded-xl border bg-card">
        {sites.map((s) => (
          <WebsiteRow key={s.id} site={s} draggable={draggable} />
        ))}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {sites.map((s, i) => (
        <WebsiteCard key={s.id} site={s} priority={i < priorityCount} draggable={draggable} />
      ))}
    </div>
  );
}
