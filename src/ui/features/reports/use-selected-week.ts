import { useMemo, useState } from 'react';
import type { LocalDayKey } from '@/core/reporting/local-calendar';
import {
  earliestStart,
  selectableWeeks,
  stepWeek,
  weekContaining,
  type SelectableWeeks,
} from '@/core/reporting/week-selection';
import type { ScreenTimeDatabase } from '@/storage/database';
import type { OpenIntervalClock } from './use-open-interval-clock';
import { useOldestIntervalStart } from './use-oldest-interval-start';

export interface SelectedWeek {
  weekStart: LocalDayKey;
  selectable: SelectableWeeks;
  canGoPrevious: boolean;
  canGoNext: boolean;
  isCurrentWeek: boolean;
  goPrevious: () => void;
  goNext: () => void;
  goToCurrentWeek: () => void;
  /** Selects the week containing a day (clamped to the selectable weeks). */
  pickDay: (day: LocalDayKey) => void;
}

interface SelectedWeekInputs {
  database: ScreenTimeDatabase;
  timeZone: string;
  clock: OpenIntervalClock;
}

function useSelectableWeeks({ database, timeZone, clock }: SelectedWeekInputs) {
  const storedOldest = useOldestIntervalStart(database);
  const { nowMilliseconds, openInterval } = clock;
  const oldestStartedAt = earliestStart([storedOldest, openInterval?.startedAt]);
  return useMemo(
    () => selectableWeeks({ oldestStartedAt, nowMilliseconds, timeZone }),
    [oldestStartedAt, nowMilliseconds, timeZone],
  );
}

/**
 * Which week the heatmap shows. The chosen week is `null` while the current week is shown, so a
 * page left open across Saturday midnight moves on by itself instead of showing a stale week.
 *
 * @example const week = useSelectedWeek({ database, timeZone, clock }); week.goPrevious()
 */
export function useSelectedWeek(inputs: SelectedWeekInputs): SelectedWeek {
  const [chosenWeek, setChosenWeek] = useState<LocalDayKey | null>(null);
  const selectable = useSelectableWeeks(inputs);
  const weekStart = weekContaining(chosenWeek ?? selectable.latest, selectable);
  const choose = (week: LocalDayKey) => setChosenWeek(week === selectable.latest ? null : week);
  return {
    weekStart,
    selectable,
    canGoPrevious: weekStart > selectable.earliest,
    canGoNext: weekStart < selectable.latest,
    isCurrentWeek: weekStart === selectable.latest,
    goPrevious: () => choose(stepWeek(weekStart, -1, selectable)),
    goNext: () => choose(stepWeek(weekStart, 1, selectable)),
    goToCurrentWeek: () => setChosenWeek(null),
    pickDay: (day) => choose(weekContaining(day, selectable)),
  };
}
