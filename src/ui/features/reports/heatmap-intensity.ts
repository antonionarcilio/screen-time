import type { IntensityLevel } from '@/core/reporting/weekly-heatmap';

// Literal class names (not built from the level) so Tailwind can see them. Every level is the
// theme's first chart colour at a different strength, so the scale follows light and dark themes;
// level 0 is outline only, which separates "no time" from "a little time" without relying on tint.
const LEVEL_CLASSES: Record<IntensityLevel, string> = {
  0: 'border-border bg-transparent',
  1: 'border-transparent bg-chart-1/20',
  2: 'border-transparent bg-chart-1/40',
  3: 'border-transparent bg-chart-1/60',
  4: 'border-transparent bg-chart-1/80',
  5: 'border-transparent bg-chart-1',
};

/** Tailwind classes that paint a cell (or a legend swatch) of the given level. */
export function intensityClasses(level: IntensityLevel): string {
  return LEVEL_CLASSES[level];
}
