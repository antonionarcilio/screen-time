import { ColorSwatch } from './ColorSwatch';
import type { ShareSlice } from './share-slices';
import { isDimmed, type SelectionProps } from './use-toggle-selection';

type CategoryLegendProps = Pick<SelectionProps, 'selectedKey' | 'onToggle'> & {
  series: ShareSlice[];
  label: string;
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

/**
 * Legend of the stacked chart: one toggle button per category. Pressing one dims the others in
 * the chart and the category list; pressing it again shows all.
 */
export function CategoryLegend(props: CategoryLegendProps) {
  return (
    <ul aria-label={props.label} className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
      {props.series.map((slice) => (
        <LegendItem key={slice.key} {...props} slice={slice} />
      ))}
    </ul>
  );
}
