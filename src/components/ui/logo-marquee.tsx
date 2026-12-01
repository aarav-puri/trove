"use client";

// Adapted from 21st.dev "Logo Marquee" by grootstudio: infinite horizontal scroll with
// mask-faded edges that slows on hover. Logos sit in monochrome until hovered and
// stop moving under prefers-reduced-motion.
import { memo, useEffect, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import useMeasure from "react-use-measure";
import { cn } from "@/lib/utils";

export type MarqueeLogo = { name: string; src: string; darkSrc?: string };

const InfiniteSlider = memo(function InfiniteSlider({
  children,
  gap = 16,
  duration = 25,
  durationOnHover,
}: {
  children: React.ReactNode;
  gap?: number;
  duration?: number;
  durationOnHover?: number;
}) {
  const reduce = useReducedMotion();
  const [currentDuration, setCurrentDuration] = useState(duration);
  const [ref, { width }] = useMeasure();
  const translation = useMotionValue(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [key, setKey] = useState(0);

  useEffect(() => {
    if (reduce) return;
    const contentSize = width + gap;
    const from = -contentSize / 2;
    const to = 0;
    const controls = isTransitioning
      ? animate(translation, [translation.get(), to], {
          ease: "linear",
          duration: currentDuration * Math.abs((translation.get() - to) / contentSize),
          onComplete: () => {
            setIsTransitioning(false);
            setKey((k) => k + 1);
          },
        })
      : animate(translation, [from, to], {
          ease: "linear",
          duration: currentDuration,
          repeat: Infinity,
          repeatType: "loop",
          onRepeat: () => translation.set(from),
        });
    return controls.stop;
  }, [key, translation, currentDuration, width, gap, isTransitioning, reduce]);

  const hover = durationOnHover
    ? {
        onHoverStart: () => {
          setIsTransitioning(true);
          setCurrentDuration(durationOnHover);
        },
        onHoverEnd: () => {
          setIsTransitioning(true);
          setCurrentDuration(duration);
        },
      }
    : {};

  return (
    <div className="overflow-hidden">
      <motion.div ref={ref} className="flex w-max motion-reduce:w-full motion-reduce:!transform-none" style={{ x: translation, gap }} {...hover}>
        <ul className="flex shrink-0 motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:!gap-x-6 motion-reduce:!gap-y-3" style={{ gap }}>{children}</ul>
        <ul aria-hidden="true" className="flex shrink-0 motion-reduce:hidden" style={{ gap }}>{children}</ul>
      </motion.div>
    </div>
  );
});

export function LogoMarquee({ logos, className }: { logos: MarqueeLogo[]; className?: string }) {
  return (
    <div className={cn("mx-auto max-w-[1080px] overflow-hidden py-3 motion-safe:[mask-image:linear-gradient(to_right,transparent,black_9%,black_91%,transparent)]", className)}>
      <InfiniteSlider gap={52} duration={54} durationOnHover={130}>
        {logos.map((logo) => (
          <li
            key={logo.name}
            className="group/logo flex shrink-0 items-center gap-2.5 text-[15px] font-medium tracking-[-0.01em] text-muted-foreground transition-colors hover:text-foreground"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo.src} alt="" className={cn("size-6 grayscale opacity-70 transition duration-300 group-hover/logo:opacity-100 group-hover/logo:grayscale-0", logo.darkSrc && "dark:hidden")} />
            {logo.darkSrc && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo.darkSrc} alt="" className="hidden size-6 grayscale opacity-70 transition duration-300 group-hover/logo:opacity-100 group-hover/logo:grayscale-0 dark:block" />
            )}
            {logo.name}
          </li>
        ))}
      </InfiniteSlider>
    </div>
  );
}

/** Leading coding agents in Stack Overflow's 2026 Developer Survey, plus chat clients. */
export const MCP_CLIENTS: MarqueeLogo[] = [
  { name: "Claude Code", src: "/logos/claude-code.svg" },
  { name: "GitHub Copilot", src: "/logos/copilot.svg", darkSrc: "/logos/copilot-dark.svg" },
  { name: "OpenAI Codex", src: "/logos/openai.svg", darkSrc: "/logos/openai-dark.svg" },
  { name: "Cursor", src: "/logos/cursor.svg", darkSrc: "/logos/cursor-dark.svg" },
  { name: "Google Antigravity", src: "/logos/antigravity.svg" },
  { name: "ChatGPT", src: "/logos/openai.svg", darkSrc: "/logos/openai-dark.svg" },
  { name: "Claude", src: "/logos/claude.svg" },
];
