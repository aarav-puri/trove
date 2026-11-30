import { cn } from "@/lib/utils";

/** Trove’s cream stack of saved pages with a folded terracotta corner. */
export function LogoMark({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/brand/trove-mark.png" alt="" width={24} height={24} className={cn("size-6", className)} />
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em]", className)}>
      <LogoMark />
      <span>Trove</span>
    </span>
  );
}
