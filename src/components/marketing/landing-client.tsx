"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { AiIcon } from "@/components/brand/ai-icon";
import { Favicon } from "@/components/library/website-visuals";
import { cn } from "@/lib/utils";
import type { DemoSite } from "./demo-search";
import { Float, SpotlightCard } from "./motion";

export function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={cn("landing-reveal", className)}
      initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function LandingNav({ signedIn }: { signedIn: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-3 text-foreground">
      {scrolled && (
        <div aria-hidden className="absolute inset-x-0 top-0 h-24 bg-linear-to-b from-background from-[45%] to-transparent" />
      )}
      <nav
        aria-label="Main"
        className={cn(
          "pointer-events-auto relative mx-auto grid h-14 max-w-[1080px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-full border px-2 transition-[background-color,box-shadow,border-color] duration-300 sm:gap-5 sm:pl-5",
          scrolled ? "border-foreground/10 bg-background/90 shadow-[0_8px_32px_-16px_oklch(0.2_0.02_50/0.3)] backdrop-blur-md" : "border-transparent bg-transparent",
        )}
      >
        <Link href="/" aria-label="Trove home" className="inline-flex">
          <Logo className="trove-wordmark" />
        </Link>
        <ul className="flex items-center justify-center gap-3 text-[13px] font-medium text-foreground/80 sm:gap-7 sm:text-sm">
          <li><a href="#features" className="inline-flex min-h-9 items-center transition-colors hover:text-foreground">Features</a></li>
          <li><a href="#mcp" className="inline-flex min-h-9 items-center transition-colors hover:text-foreground">MCP</a></li>
        </ul>
        <Link href={signedIn ? "/app" : "/sign-in"} aria-label={signedIn ? "Open library" : undefined} className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-foreground px-3 text-[13.5px] font-medium text-background transition-opacity hover:opacity-90 sm:px-4">
          {signedIn ? <><span className="sm:hidden">Library</span><span className="hidden sm:inline">Open library</span></> : "Sign in"}
          <ArrowRight className="hidden size-3.5 sm:block" />
        </Link>
      </nav>
    </header>
  );
}

const PROMPTS = [
  "Use the dark landing pages I saved as inspiration for my homepage.",
  "Compare the layouts of the pricing pages I saved.",
  "Find dashboard designs I saved for my new app.",
];

export function AssistantExamples() {
  return (
    <ul className="grid gap-3 md:grid-cols-3">
      {PROMPTS.map((prompt) => (
        <li key={prompt} className="flex items-start gap-3 rounded-xl border bg-card px-4 py-4 text-[15px] leading-6">
          <AiIcon aria-hidden className="mt-1 size-4 shrink-0 text-ember" />
          <span>“{prompt}”</span>
        </li>
      ))}
    </ul>
  );
}

/** What Trove keeps when a site is saved, using a real sample site. */
export function SaveVignette({ site }: { site: DemoSite }) {
  const fields: [string, string][] = [
    ["Title", site.title],
    ["Domain", site.domain],
    ["Collection", site.collection],
  ];
  return (
    <div className="relative grid items-center gap-6 sm:grid-cols-[1.1fr_1fr]">
      <Float distance={7} duration={6}>
        <div className="overflow-hidden rounded-xl border bg-card p-1.5 shadow-[0_30px_60px_-30px_oklch(0.25_0.04_50/0.45)] [transform:rotate(-2.5deg)]">
          {site.shot && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={site.shot} alt="" loading="lazy" className="aspect-[16/10] w-full rounded-lg object-cover object-top" />
          )}
        </div>
      </Float>
      <SpotlightCard className="p-5">
        <p className="mb-3 flex items-center gap-2 text-[13px] font-medium text-ember">
          <Favicon src={site.favicon} domain={site.domain} className="size-4" /> Read from the page
        </p>
        {fields.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 border-t py-2.5 text-[14px]">
            <span className="text-muted-foreground">{k}</span>
            <span className="truncate text-right font-medium">{v}</span>
          </div>
        ))}
        <div className="flex justify-between gap-4 border-t pt-2.5 text-[14px]">
          <span className="text-muted-foreground">Page text</span>
          <span className="tabular font-medium">Saved</span>
        </div>
      </SpotlightCard>
    </div>
  );
}
