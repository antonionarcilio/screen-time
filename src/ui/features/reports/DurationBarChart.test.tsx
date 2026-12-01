import type { ComponentProps } from 'react';
import { render, screen } from '@testing-library/react';
import { installEnglishTranslations } from '@/testing/install-translations';
import { ChartContainer, ChartTooltipContent } from '@/ui/components/ui/chart';
import { DurationTooltipContent } from './DurationBarChart';
import { weekdayLabel } from './weekday-labels';

// The axis label formatters the real charts use for each category.
const FORMATTERS: Record<string, (value: string | number) => string> = {
  weekday: weekdayLabel,
  hour: (hour) => `${hour}h`,
  day: (day) => String(day),
};

// Unlike the shared stub, this observer reports a size: Recharts' responsive container only mounts
// its children (here, the tooltip) once it has one.
function stubSizedResizeObserver(): void {
  globalThis.ResizeObserver = class {
    constructor(private readonly onResize: ResizeObserverCallback) {}
    observe(target: Element): void {
      const contentRect = { width: 500, height: 300 } as DOMRectReadOnly;
      this.onResize([{ target, contentRect } as ResizeObserverEntry], this);
    }
    unobserve(): void {}
    disconnect(): void {}
  };
}

const config = { totalMilliseconds: { label: 'Time', color: 'var(--chart-1)' } };

// Recharts' payload type also carries internals the tooltip never reads, hence the cast.
const barPayload = (entry: Record<string, number | string>) =>
  [
    { dataKey: 'totalMilliseconds', name: 'totalMilliseconds', value: 3_600_000, payload: entry },
  ] as unknown as ComponentProps<typeof ChartTooltipContent>['payload'];

// What Recharts hands the tooltip for a bar: the category as `label` (a NUMBER for hours and
// weekdays, a string for days) plus the bar's entry under payload[0].payload.
function renderTooltip(
  categoryKey: string,
  entry: Record<string, number | string>,
  label: number | string,
) {
  render(
    <ChartContainer config={config}>
      <DurationTooltipContent
        active
        label={label}
        categoryKey={categoryKey}
        formatLabel={FORMATTERS[categoryKey] ?? String}
        payload={barPayload(entry)}
      />
    </ChartContainer>,
  );
}

describe('DurationTooltipContent', () => {
  beforeEach(() => {
    installEnglishTranslations();
    stubSizedResizeObserver();
  });

  // Regression: shadcn replaces a non-string label with the series name ("Time"), so hovering the
  // weekday chart threw "Invalid weekday: got Time" and unmounted the whole options page.
  it('labels a weekday bar with its weekday, not with the series name', () => {
    renderTooltip('weekday', { weekday: 2, totalMilliseconds: 3_600_000 }, 2);
    expect(screen.getByText('Tue')).toBeInTheDocument();
  });

  it('labels an hour bar with its hour, not "Timeh"', () => {
    renderTooltip('hour', { hour: 11, totalMilliseconds: 3_600_000 }, 11);
    expect(screen.getByText('11h')).toBeInTheDocument();
  });

  it('keeps labelling a day bar, whose label is already a string', () => {
    renderTooltip('day', { day: '2026-11-25', totalMilliseconds: 3_600_000 }, '2026-11-25');
    expect(screen.getByText('2026-11-25')).toBeInTheDocument();
  });
});
