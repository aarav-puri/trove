"use client";

import { useState } from "react";
import { Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { imageSrc } from "@/lib/format";

export function Favicon({ src, domain, className }: { src: string | null | undefined; domain: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span
        aria-hidden
        className={cn(
          "inline-flex size-4 shrink-0 items-center justify-center rounded-[5px] bg-muted text-[9px] font-semibold uppercase text-muted-foreground",
          className,
        )}
      >
        {domain.replace(/^www\./, "")[0] ?? <Globe className="size-3" />}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn("size-4 shrink-0 rounded-[4px] object-contain", className)}
    />
  );
}

/**
 * Website preview: our own screenshot first, then the site's Open Graph image,
 * then a typographic cover. Never a stock image.
 */
export function WebsiteThumb({
  screenshotPath,
  ogImageUrl,
  title,
  domain,
  faviconUrl,
  pending,
  className,
  priority,
}: {
  screenshotPath: string | null;
  ogImageUrl: string | null;
  title: string;
  domain: string;
  faviconUrl?: string | null;
  pending?: boolean;
  className?: string;
  priority?: boolean;
}) {
  const candidates = [imageSrc(screenshotPath), ogImageUrl].filter(Boolean) as string[];
  const [index, setIndex] = useState(0);
  const src = candidates[index];

  return (
    <div className={cn("relative aspect-[16/10] overflow-hidden bg-muted", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          src={src}
          alt=""
          loading={priority ? "eager" : "lazy"}
          referrerPolicy="no-referrer"
          onError={() => setIndex((i) => i + 1)}
          className="size-full object-cover object-top transition-transform duration-500 ease-out group-hover/card:scale-[1.025]"
        />
      ) : (
        <div className="flex size-full flex-col justify-between bg-[linear-gradient(160deg,var(--muted),var(--background))] p-4">
          <Favicon src={faviconUrl} domain={domain} className="size-6 rounded-md" />
          <div>
            <p className="line-clamp-2 text-lg font-medium leading-tight tracking-[-0.02em] text-foreground/80">{title}</p>
            <p className="mt-1 text-xs text-muted-foreground">{domain}</p>
          </div>
        </div>
      )}
      {pending && (
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 animate-pulse bg-background/40" />
          <span className="absolute bottom-2 left-2 rounded-full border bg-background/90 px-2 py-0.5 text-[11px] text-muted-foreground">
            Capturing preview…
          </span>
        </div>
      )}
    </div>
  );
}
