"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getWebsiteDetailAction, type WebsiteDetailPayload } from "@/server/actions";
import { WebsiteDetail } from "./website-detail";

export function WebsitePage({ initial }: { initial: WebsiteDetailPayload }) {
  const router = useRouter();
  const [data, setData] = useState(initial);
  useEffect(() => setData(initial), [initial]);
  const reload = useCallback(async () => {
    const next = await getWebsiteDetailAction(initial.website.id);
    if (next) setData(next);
  }, [initial.website.id]);
  const processing = data.website.status === "pending";
  useEffect(() => {
    if (!processing) return;
    const t = setInterval(reload, 2000);
    return () => clearInterval(t);
  }, [processing, reload]);
  return <WebsiteDetail data={data} onChange={reload} onDeleted={() => router.push("/app")} variant="page" />;
}
