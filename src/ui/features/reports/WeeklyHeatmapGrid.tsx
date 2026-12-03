import { useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import type { HeatmapCell, HeatmapDay, WeeklyHeatmap } from '@/core/reporting/weekly-heatmap';
import { translate } from '@/platform/translate';
import { dayRowLabel, describeHeatmapCell, hourHeaderLabel } from './heatmap-labels';
import { intensityClasses } from './heatmap-intensity';
import { moveCellPosition, type CellPosition } from './heatmap-keyboard';

const ROW_CLASSES = 'grid grid-cols-[4.5rem_repeat(24,minmax(0,1fr))] items-center gap-1';

interface CellProps {
  day: HeatmapDay;
  cell: HeatmapCell;
  position: CellPosition;
  tabStop: boolean;
  onActivate: (description: string | null) => void;
}

function HeatmapGridCell({ day, cell, position, tabStop, onActivate }: CellProps) {
  const description = describeHeatmapCell(day, cell);
  return (
    <div
      role="gridcell"
      aria-label={description}
      title={description}
      tabIndex={tabStop ? 0 : -1}
      data-position={`${position.row}-${position.column}`}
      data-level={cell.level}
      onMouseEnter={() => onActivate(description)}
      onMouseLeave={() => onActivate(null)}
      onFocus={() => onActivate(description)}
      onBlur={() => onActivate(null)}
      className={`focus-visible:ring-ring h-[30px] rounded-[3px] border outline-none focus-visible:ring-2 ${intensityClasses(cell.level)}`}
    />
  );
}

function HourHeaderRow() {
  return (
    <div role="row" className={ROW_CLASSES}>
      <span role="columnheader">
        <span className="sr-only">{translate('reportsHeatmapCornerLabel')}</span>
      </span>
      {Array.from({ length: 24 }, (_unused, hour) => (
        <span
          key={hour}
          role="columnheader"
          className="text-muted-foreground text-center text-[11px]"
        >
          {hourHeaderLabel(hour)}
        </span>
      ))}
    </div>
  );
}

interface GridState {
  tabStop: CellPosition;
  onActivate: (description: string | null) => void;
}

function DayRow({ day, row, state }: { day: HeatmapDay; row: number; state: GridState }) {
  return (
    <div role="row" className={ROW_CLASSES}>
      <span role="rowheader" className="text-muted-foreground text-[11px] whitespace-nowrap">
        {dayRowLabel(day)}
      </span>
      {day.cells.map((cell) => (
        <HeatmapGridCell
          key={cell.hour}
          day={day}
          cell={cell}
          position={{ row, column: cell.hour }}
          tabStop={state.tabStop.row === row && state.tabStop.column === cell.hour}
          onActivate={state.onActivate}
        />
      ))}
    </div>
  );
}

/** One focusable stop for the whole grid (roving tabindex); arrows then move between cells. */
function useCellNavigation(rowCount: number) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [tabStop, setTabStop] = useState<CellPosition>({ row: 0, column: 0 });
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const [row, column] = (target.dataset.position ?? '').split('-').map(Number);
    if (row === undefined || column === undefined) return;
    const next = moveCellPosition({ row, column }, event.key, rowCount, 24);
    if (next === null) return;
    event.preventDefault();
    setTabStop(next);
    gridRef.current
      ?.querySelector<HTMLElement>(`[data-position="${next.row}-${next.column}"]`)
      ?.focus();
  };
  return { gridRef, tabStop, onKeyDown };
}

function GridRows({ days, state }: { days: readonly HeatmapDay[]; state: GridState }) {
  return (
    <>
      <HourHeaderRow />
      {days.map((day, row) => (
        <DayRow key={day.day} day={day} row={row} state={state} />
      ))}
    </>
  );
}

interface GridFrameProps {
  gridRef: RefObject<HTMLDivElement | null>;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  children: ReactNode;
}

function GridFrame({ gridRef, onKeyDown, children }: GridFrameProps) {
  return (
    <div
      ref={gridRef}
      role="grid"
      aria-label={translate('reportsHeatmapGridLabel')}
      onKeyDown={onKeyDown}
      className="flex min-w-[40rem] flex-col gap-1"
    >
      {children}
    </div>
  );
}

function GridReadout({ description }: { description: string | null }) {
  return (
    <p data-testid="heatmap-readout" className="text-muted-foreground min-h-5 text-[13px]">
      {description}
    </p>
  );
}

/**
 * The heatmap as plain markup exposed as an ARIA grid: weekday rows by hour columns, a label per
 * cell, and the hovered or focused cell's exact value repeated in a readout line below.
 */
export function WeeklyHeatmapGrid({ heatmap }: { heatmap: WeeklyHeatmap }) {
  const [activeDescription, setActiveDescription] = useState<string | null>(null);
  const { gridRef, tabStop, onKeyDown } = useCellNavigation(heatmap.days.length);
  const state = { tabStop, onActivate: setActiveDescription };
  return (
    <div className="flex flex-col gap-2">
      <div className="overflow-x-auto">
        <GridFrame gridRef={gridRef} onKeyDown={onKeyDown}>
          <GridRows days={heatmap.days} state={state} />
        </GridFrame>
      </div>
      <GridReadout description={activeDescription} />
    </div>
  );
}
