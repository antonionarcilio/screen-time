import type { IntensityLevel } from '@/core/reporting/weekly-heatmap';
import { translate } from '@/platform/translate';
import { intensityClasses } from './heatmap-intensity';

const LEVELS: IntensityLevel[] = [0, 1, 2, 3, 4, 5];

function Swatch({ level }: { level: IntensityLevel }) {
  const label =
    level === 0
      ? translate('reportsHeatmapLegendNone')
      : translate('reportsHeatmapLegendLevel', [String(level)]);
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`size-4 rounded-[3px] border ${intensityClasses(level)}`}
    />
  );
}

/** Scale of the shading: the outlined "no time" cell, then five steps from less to more. */
export function HeatmapLegend() {
  return (
    <div
      role="group"
      aria-label={translate('reportsHeatmapLegendLabel')}
      className="text-muted-foreground flex items-center gap-1.5 text-xs"
    >
      <span>{translate('reportsHeatmapLegendLess')}</span>
      {LEVELS.map((level) => (
        <Swatch key={level} level={level} />
      ))}
      <span>{translate('reportsHeatmapLegendMore')}</span>
    </div>
  );
}
