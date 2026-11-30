/** Collection colours: soft, low-saturation fields drawn from the brand palette. */
export const PALETTE = {
  ember: { label: "Ember", swatch: "oklch(0.7 0.15 45)", soft: "oklch(0.95 0.04 55)", softDark: "oklch(0.3 0.06 45)" },
  sage: { label: "Sage", swatch: "oklch(0.68 0.07 150)", soft: "oklch(0.95 0.025 150)", softDark: "oklch(0.29 0.035 150)" },
  sky: { label: "Sky", swatch: "oklch(0.68 0.08 235)", soft: "oklch(0.95 0.022 235)", softDark: "oklch(0.29 0.04 240)" },
  plum: { label: "Plum", swatch: "oklch(0.62 0.09 330)", soft: "oklch(0.95 0.022 330)", softDark: "oklch(0.29 0.045 330)" },
  butter: { label: "Butter", swatch: "oklch(0.82 0.12 90)", soft: "oklch(0.96 0.04 95)", softDark: "oklch(0.31 0.05 90)" },
  slate: { label: "Slate", swatch: "oklch(0.55 0.01 260)", soft: "oklch(0.95 0.004 260)", softDark: "oklch(0.27 0.006 260)" },
} as const;

export type PaletteKey = keyof typeof PALETTE;

export function paletteOf(key: string | null | undefined) {
  return PALETTE[(key as PaletteKey) in PALETTE ? (key as PaletteKey) : "ember"];
}
