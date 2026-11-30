import { cn } from "@/lib/utils";

/**
 * Slow mesh gradient built from the brand palette: peach, coral, butter and sage,
 * blurred together with a touch of film grain. Pure CSS; still under reduced motion.
 */
export function MeshGradient({ className }: { className?: string }) {
  const blob = "absolute rounded-full blur-[90px] will-change-transform motion-safe:animate-[mesh-drift_var(--d)_ease-in-out_infinite]";
  return (
    <div aria-hidden className={cn("grain pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className={blob} style={{ "--d": "22s", left: "-10%", top: "-20%", width: "55%", height: "70%", background: "oklch(0.88 0.08 50)" } as React.CSSProperties} />
      <div className={blob} style={{ "--d": "26s", right: "-12%", top: "-10%", width: "50%", height: "60%", background: "oklch(0.8 0.12 35)", animationDelay: "-6s" } as React.CSSProperties} />
      <div className={blob} style={{ "--d": "30s", left: "25%", top: "25%", width: "45%", height: "55%", background: "oklch(0.93 0.09 92)", animationDelay: "-12s" } as React.CSSProperties} />
      <div className={blob} style={{ "--d": "28s", right: "5%", bottom: "-25%", width: "50%", height: "60%", background: "oklch(0.86 0.06 150)", animationDelay: "-3s" } as React.CSSProperties} />
    </div>
  );
}
