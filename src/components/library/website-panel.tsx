"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { getWebsiteDetailAction, type WebsiteDetailPayload } from "@/server/actions";
import { WebsiteDetail, WebsiteDetailSkeleton } from "./website-detail";

type Ctx = { open: (id: string) => void; close: () => void };
const PanelContext = createContext<Ctx>({ open: () => {}, close: () => {} });

export function useWebsitePanel() {
  return useContext(PanelContext);
}

/** Side panel for website details, addressable with ?w=<id> so it survives refresh and back/forward. */
export function WebsitePanelProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const id = params.get("w");
  const [data, setData] = useState<WebsiteDetailPayload | null>(null);
  const [missing, setMissing] = useState(false);

  const setParam = useCallback(
    (value: string | null) => {
      const next = new URLSearchParams(params.toString());
      if (value) next.set("w", value);
      else next.delete("w");
      const qs = next.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  const load = useCallback(async (wid: string) => {
    const res = await getWebsiteDetailAction(wid);
    setMissing(!res);
    setData(res);
  }, []);

  useEffect(() => {
    setData(null);
    setMissing(false);
    if (id) void load(id);
  }, [id, load]);

  // Keep polling while the page is still being read or captured.
  const processing = data?.website.status === "pending";
  useEffect(() => {
    if (!id || !processing) return;
    const t = setInterval(() => void load(id).then(() => router.refresh()), 2000);
    return () => clearInterval(t);
  }, [id, processing, load, router]);

  return (
    <PanelContext.Provider value={{ open: (wid) => setParam(wid), close: () => setParam(null) }}>
      {children}
      <Sheet open={!!id} onOpenChange={(o) => !o && setParam(null)}>
        <SheetContent side="right" className="w-full gap-0 overflow-y-auto overflow-x-hidden p-0 sm:max-w-[560px]">
          <SheetTitle className="sr-only">{data?.website.title ?? "Website details"}</SheetTitle>
          {missing ? (
            <p className="p-8 text-sm text-muted-foreground">This website isn&apos;t in your library any more.</p>
          ) : data ? (
            <WebsiteDetail data={data} onChange={() => id && load(id)} onDeleted={() => setParam(null)} variant="panel" />
          ) : (
            <WebsiteDetailSkeleton />
          )}
        </SheetContent>
      </Sheet>
    </PanelContext.Provider>
  );
}
