import type { SVGProps } from "react";

/**
 * Trove's AI glyph: a speech bubble holding the three "saved page" lines from the logo.
 * Says "ask your library" rather than the generic sparkle. Matches lucide's 24px stroke grid,
 * so it takes the same className / strokeWidth props as the other icons.
 */
export function AiIcon({ strokeWidth = 1.75, className, ...props }: SVGProps<SVGSVGElement> & { strokeWidth?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className ?? "size-4"}
      {...props}
    >
      <path d="M5.5 3.5h13a2.5 2.5 0 0 1 2.5 2.5v8.5a2.5 2.5 0 0 1-2.5 2.5H11l-4.6 3.6a.5.5 0 0 1-.8-.4V17H5.5A2.5 2.5 0 0 1 3 14.5V6a2.5 2.5 0 0 1 2.5-2.5Z" />
      <path d="M7.5 8h9" />
      <path d="M7.5 11h9" />
      <path d="M7.5 14h4.5" />
    </svg>
  );
}
