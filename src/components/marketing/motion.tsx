"use client";

/**
 * Motion pieces ported from Assure and recoloured for Trove's light and dark themes.
 * Everything settles to its final state under prefers-reduced-motion.
 */
import { useId, useRef } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Each line rises out of a blur with its own glass-inspired gradient. */
export function HeroHeadline({ lines }: { lines: string[] }) {
  const reduce = useReducedMotion();
  return (
    <span aria-label={lines.join(" ")} className="block">
      {lines.map((line, index) => (
        <span key={line} aria-hidden="true" className="block">
          <motion.span
            className="hero-headline-line"
            data-accent={index === lines.length - 1 ? "" : undefined}
            initial={reduce ? false : { opacity: 0, y: "0.3em", filter: "blur(10px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.9, delay: 0.1 + index * 0.22, ease: EASE }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

function ScrollWord({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.22, 1]);
  return <motion.span style={{ opacity }}>{children}</motion.span>;
}

/** Text that starts faint and lights up word by word as it scrolls into view. */
export function ScrollHighlight({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.88", "end 0.5"] });
  const words = text.split(" ");
  if (reduce) return <span className={className}>{text}</span>;
  return (
    <span ref={ref} className={className} aria-label={text}>
      {words.map((w, i) => (
        <ScrollWord key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
          {w + (i < words.length - 1 ? " " : "")}
        </ScrollWord>
      ))}
    </span>
  );
}

const TILT = 5;
const SPRING = { stiffness: 180, damping: 18, mass: 0.6 };

/** A card that tilts toward the cursor, with a light that follows it and a slow light around its border. */
export function SpotlightCard({ children, className, style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const id = useId();
  const offset = -([...id].reduce((s, c) => s + c.charCodeAt(0), 0) % 9);
  const rx = useSpring(0, SPRING);
  const ry = useSpring(0, SPRING);

  return (
    <motion.div
      ref={ref}
      onPointerMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        el.style.setProperty("--mx", `${x}px`);
        el.style.setProperty("--my", `${y}px`);
        if (reduce || e.pointerType !== "mouse") return;
        const k = Math.min(1, 420 / Math.max(r.width, r.height));
        ry.set(((x / r.width) * 2 - 1) * TILT * k);
        rx.set(-((y / r.height) * 2 - 1) * TILT * k);
      }}
      onPointerLeave={() => {
        rx.set(0);
        ry.set(0);
      }}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1100, ...style }}
      whileHover={reduce ? undefined : { y: -4 }}
      transition={{ type: "spring", stiffness: 260, damping: 22 }}
      className={cn("spotlight rounded-2xl border bg-card", className)}
    >
      {children}
      <div aria-hidden className="spotlight-fill" />
      <div aria-hidden className="spotlight-orbit" style={{ animationDelay: `${offset}s` }} />
      <div aria-hidden className="spotlight-edge" />
    </motion.div>
  );
}

/** Gentle float. */
export function Float({ children, className, distance = 8, duration = 5, delay = 0 }: { children: React.ReactNode; className?: string; distance?: number; duration?: number; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      animate={reduce ? undefined : { y: [0, -distance, 0] }}
      transition={{ duration, delay, repeat: Infinity, ease: "easeInOut" }}
    >
      {children}
    </motion.div>
  );
}
