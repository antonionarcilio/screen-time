import { addDays, parseLocalDayKey, type LocalDayKey } from '@/core/reporting/local-calendar';
import { DAYS_PER_WEEK } from '@/core/reporting/local-week';
import { translate } from '@/platform/translate';
import { Button } from '@/ui/components/ui/button';
import { Input } from '@/ui/components/ui/input';
import { Label } from '@/ui/components/ui/label';
import type { SelectedWeek } from './use-selected-week';

const PICK_INPUT_ID = 'reports-heatmap-week-pick';

/** "2026-03-15 to 2026-03-21": full ISO dates, unambiguous in every language and across years. */
export function describeWeekRange(weekStart: LocalDayKey): string {
  return translate('reportsWeekRange', [weekStart, addDays(weekStart, DAYS_PER_WEEK - 1)]);
}

function isCompleteDay(value: string): boolean {
  try {
    parseLocalDayKey(value);
    return true;
  } catch {
    return false;
  }
}

function WeekPicker({ week }: { week: SelectedWeek }) {
  const { earliest, today } = week.selectable;
  return (
    <div className="flex items-center gap-2">
      <Label htmlFor={PICK_INPUT_ID}>{translate('reportsWeekPickLabel')}</Label>
      <Input
        id={PICK_INPUT_ID}
        type="date"
        className="w-auto"
        value={week.weekStart}
        min={earliest}
        max={today}
        onChange={(event) => isCompleteDay(event.target.value) && week.pickDay(event.target.value)}
      />
    </div>
  );
}

function WeekButtons({ week }: { week: SelectedWeek }) {
  return (
    <>
      <Button variant="outline" disabled={!week.canGoPrevious} onClick={week.goPrevious}>
        {translate('reportsWeekPrevious')}
      </Button>
      <Button variant="outline" disabled={!week.canGoNext} onClick={week.goNext}>
        {translate('reportsWeekNext')}
      </Button>
      <Button variant="outline" onClick={week.goToCurrentWeek}>
        {translate('reportsWeekCurrent')}
      </Button>
    </>
  );
}

/**
 * Previous, next and "this week" buttons, the displayed week's date range (announced politely
 * when it changes) and a date input that selects the week containing the picked day. Everything
 * is a native control, so Tab, Enter, Space and the browser's date editing work without a mouse.
 */
export function WeekSelector({ week }: { week: SelectedWeek }) {
  return (
    <div
      role="group"
      aria-label={translate('reportsWeekSelectorLabel')}
      className="flex flex-wrap items-center gap-2"
    >
      <WeekButtons week={week} />
      <WeekPicker week={week} />
      <p role="status" className="text-sm font-medium">
        {describeWeekRange(week.weekStart)}
      </p>
    </div>
  );
}
