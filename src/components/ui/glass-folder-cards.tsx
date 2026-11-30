import { useId, type CSSProperties } from "react";
import { paletteOf } from "@/lib/palette";
import { cn } from "@/lib/utils";
import styles from "./glass-folder-cards.module.css";

// Panel outlines from the supplied Glass Folder Cards component.
const BACK_PATH = "M0 56A22 22 0 0 1 22 34L146 34C170 34 172 0 198 0L318 0A22 22 0 0 1 340 22L340 250A22 22 0 0 1 318 272L22 272A22 22 0 0 1 0 250Z";
const FRONT_PATH = "M0 22A22 22 0 0 1 22 0L118 0C144 0 146 32 172 32L318 32A22 22 0 0 1 340 54L340 176A22 22 0 0 1 318 198L22 198A22 22 0 0 1 0 176Z";

function folderColors(color: string) {
  const palette = paletteOf(color);
  return {
    "--folder-swatch": palette.swatch,
    "--folder-soft": palette.soft,
    "--folder-soft-dark": palette.softDark,
  } as CSSProperties;
}

export function CollectionIcon({ color, className }: { color: string; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 344 276"
      className={cn(styles.folder, "size-3.5 shrink-0", className)}
      style={folderColors(color)}
    >
      <g transform="translate(2 2)">
        <path className={styles.iconBack} d={BACK_PATH} />
        <path className={styles.iconFront} d={FRONT_PATH} transform="translate(0 74)" />
      </g>
    </svg>
  );
}

export function GlassFolderCover({ color, previews }: { color: string; previews: { id: string; src: string }[] }) {
  const clipId = useId();

  return (
    <div aria-hidden="true" className={cn(styles.folder, styles.cover)} style={folderColors(color)}>
      <div className={styles.stage}>
        <svg className={styles.back} viewBox="0 0 340 272">
          <path d={BACK_PATH} />
        </svg>
        {previews.map(({ id, src }, index) => {
          const offset = index - (previews.length - 1) / 2;
          return (
            <div
              className={styles.sheet}
              key={id}
              style={{ "--folder-offset": `${offset * 21}%`, "--folder-rotation": `${offset * 7}deg` } as CSSProperties}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" loading="lazy" draggable={false} referrerPolicy="no-referrer" />
            </div>
          );
        })}
        <div className={styles.front} style={{ clipPath: `url("#${clipId}")` }} />
        <svg className={styles.rim} viewBox="0 0 340 198">
          <defs>
            <clipPath id={clipId} clipPathUnits="objectBoundingBox">
              <path d={FRONT_PATH} transform="scale(0.00294117647 0.00505050505)" />
            </clipPath>
          </defs>
          <path d={FRONT_PATH} />
        </svg>
      </div>
    </div>
  );
}
