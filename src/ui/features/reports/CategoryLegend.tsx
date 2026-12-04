import { ColorSwatch } from './ColorSwatch';
import type { ShareSlice } from './share-slices';
import { isDimmed, type SelectionProps } from './use-toggle-selection';

type CategoryLegendProps = Pick<SelectionProps, 'selectedKey' | 'onToggle'> & {
  series: ShareSlice[];
  label: string;
  /** Last legend entry for the chart's average line, e.g. "Daily average 01:30:00". */
  averageLabel?: string;
};

function LegendItem(props: CategoryLegendProps & { slice: ShareSlice }) {
  const { slice } = props;
  const dimming = isDimmed(props.selectedKey, slice.key) ? 'opacity-40' : '';
  return (
    <li>
      <button
        type="button"
        aria-pressed={props.selectedKey === slice.key}
        className={`hover:bg-muted flex items-center gap-1.5 rounded-sm px-1 py-0.5 ${dimming}`}
        onClick={() => props.onToggle(slice.key)}
      >
        <ColorSwatch color={slice.color} />
        {slice.label}
      </button>
    </li>
  );
}

function AverageItem({ label }: { label: string }) {
  return (
    <li className="text-muted-foreground flex items-center gap-1.5 px-1 py-0.5">
      <span aria-hidden="true" className="bg-category-rose h-0.5 w-3.5" />
      {label}
    </li>
  );
}

/**
 * Legend of the stacked chart: one toggle button per category. Pressing one dims the others in
 * the chart and the category list; pressing it again shows all.
 */
export function CategoryLegend(props: CategoryLegendProps) {
  return (
    <ul
      aria-label={props.label}
      className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs"
    >
      {props.series.map((slice) => (
        <LegendItem key={slice.key} {...props} slice={slice} />
      ))}
      {props.averageLabel !== undefined && <AverageItem label={props.averageLabel} />}
    </ul>
  );
}
