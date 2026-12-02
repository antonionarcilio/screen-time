import type { ShareSlice } from './share-slices';
import { ClearSelectionButton } from './ClearSelectionButton';
import { ColorSwatch } from './ColorSwatch';
import { isDimmed, type SelectionProps } from './use-toggle-selection';

interface CategoryShareListProps extends SelectionProps {
  slices: ShareSlice[];
  totalMilliseconds: number;
  clearLabel: string;
}

const sharePercent = (slice: ShareSlice, total: number) =>
  total === 0 ? 0 : Math.round((slice.totalMilliseconds / total) * 100);

function ShareBar(props: { slice: ShareSlice; percent: number }) {
  return (
    <span aria-hidden="true" className="bg-muted block h-1.5 w-full overflow-hidden rounded-full">
      <span
        className="block h-full rounded-full"
        style={{ width: `${props.percent}%`, backgroundColor: props.slice.color }}
      />
    </span>
  );
}

const ROW_LAYOUT =
  'hover:bg-muted grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-2 gap-y-1 rounded-sm px-1 py-1.5 text-left text-sm';

function RowContents(props: { slice: ShareSlice; percent: number }) {
  return (
    <>
      <ColorSwatch color={props.slice.color} />
      <span className="truncate">{props.slice.label}</span>
      <span className="text-muted-foreground tabular-nums">{props.percent}%</span>
      <span className="col-start-2 col-end-4">
        <ShareBar slice={props.slice} percent={props.percent} />
      </span>
    </>
  );
}

function CategoryRow(props: CategoryShareListProps & { slice: ShareSlice }) {
  const { slice } = props;
  const percent = sharePercent(slice, props.totalMilliseconds);
  const dimming = isDimmed(props.selectedKey, slice.key) ? 'opacity-40' : '';
  return (
    <li>
      <button
        type="button"
        aria-pressed={props.selectedKey === slice.key}
        className={`${ROW_LAYOUT} ${dimming}`}
        onClick={() => props.onToggle(slice.key)}
      >
        <RowContents slice={slice} percent={percent} />
      </button>
    </li>
  );
}

/**
 * Categories as a list (color square, name, progress bar, percentage). Each row is a toggle
 * button linked with the stacked daily chart; a clear control appears while one is selected.
 */
export function CategoryShareList(props: CategoryShareListProps) {
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col">
        {props.slices.map((slice) => (
          <CategoryRow key={slice.key} {...props} slice={slice} />
        ))}
      </ul>
      <ClearSelectionButton
        visible={props.selectedKey !== null}
        label={props.clearLabel}
        onClick={props.onClear}
      />
    </div>
  );
}
