import type { IntensityLevel } from '@/core/reporting/weekly-heatmap';

// Literal class names (not built from the level) so Tailwind can see them. Levels 1 to 5 are the
// prototype's heat tokens (the lightest, heat-1, is left out so the busiest hours keep the darkest
// token); the tokens are themed, so the scale follows light and dark. Level 0 is outline only,
// which separates "no time" from "a little time" without relying on tint.
const LEVEL_CLASSES: Record<IntensityLevel, string> = {
  0: 'border-border bg-transparent',
  1: 'border-transparent bg-heat-2',
  2: 'border-transparent bg-heat-3',
  3: 'border-transparent bg-heat-4',
  4: 'border-transparent bg-heat-5',
  5: 'border-transparent bg-heat-6',
};

/** Tailwind classes that paint a cell (or a legend swatch) of the given level. */
export function intensityClasses(level: IntensityLevel): string {
  return LEVEL_CLASSES[level];
}
