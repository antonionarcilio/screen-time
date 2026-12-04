import type { SiteVariation, VariationDelta } from '@/core/observation/observed-variation';
import { Badge } from '@/ui/components/ui/badge';
import { TableCell } from '@/ui/components/ui/table';
import { translateVariationDelta } from '@/ui/lib/translate-variation-delta';

const SPARKLINE_HEIGHT_PIXELS = 22;
const SPARKLINE_MINIMUM_BAR_PIXELS = 2;
// Leaves a pixel of air above the busiest bar, as in the prototype (20 of 22).
const SPARKLINE_TALLEST_BAR_PIXELS = 20;

function barHeight(heightRatio: number): number {
  return Math.max(
    SPARKLINE_MINIMUM_BAR_PIXELS,
    Math.round(heightRatio * SPARKLINE_TALLEST_BAR_PIXELS),
  );
}

/** Four weekly bars, the current week in the chart green and the earlier ones in neutral. */
function WeeklySparkline({ variation }: { variation: SiteVariation }) {
  return (
    <div
      className="flex w-10 items-end gap-[3px]"
      style={{ height: SPARKLINE_HEIGHT_PIXELS }}
      aria-hidden="true"
    >
      {variation.bars.map((bar, index) => (
        <span
          key={index}
          className={`w-[7px] rounded-[2px] ${bar.isCurrent ? 'bg-chart-1' : 'bg-chart-3'}`}
          style={{ height: barHeight(bar.heightRatio) }}
        />
      ))}
    </div>
  );
}

// Growth (and a site that just showed up) is the highlighted tone; a drop or no change stays muted.
function deltaTone(delta: VariationDelta): 'success' | 'neutral' {
  return delta.kind === 'new' || delta.kind === 'up' ? 'success' : 'neutral';
}

/** The Variacao column of a row: the weekly sparkline and the change badge of the last week. */
export function DiscoverVariationCell({ variation }: { variation: SiteVariation }) {
  return (
    <TableCell className="px-0">
      <div className="flex items-center gap-2.5">
        <WeeklySparkline variation={variation} />
        <Badge tone={deltaTone(variation.delta)} className="px-2 font-semibold">
          {translateVariationDelta(variation.delta)}
        </Badge>
      </div>
    </TableCell>
  );
}
