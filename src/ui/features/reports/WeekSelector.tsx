import { ChevronLeftIcon, ChevronRightIcon, type LucideIcon } from 'lucide-react';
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
      <Label htmlFor={PICK_INPUT_ID} className="text-muted-foreground text-xs">
        {translate('reportsWeekPickLabel')}
      </Label>
      <Input
        id={PICK_INPUT_ID}
        type="date"
        className="h-8 w-auto text-[13px]"
        value={week.weekStart}
        min={earliest}
        max={today}
        onChange={(event) => isCompleteDay(event.target.value) && week.pickDay(event.target.value)}
      />
    </div>
  );
}

const ARROW_BUTTON_CLASSES = 'size-[26px] rounded-sm';

interface ArrowButtonProps {
  label: string;
  icon: LucideIcon;
  disabled: boolean;
  onClick: () => void;
}

function ArrowButton({ label, icon: Icon, disabled, onClick }: ArrowButtonProps) {
  return (
    <Button
      variant="secondary"
      size="icon-xs"
      className={ARROW_BUTTON_CLASSES}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon aria-hidden="true" />
    </Button>
  );
}

function WeekArrows({ week }: { week: SelectedWeek }) {
  const previous = { label: translate('reportsWeekPrevious'), icon: ChevronLeftIcon };
  const next = { label: translate('reportsWeekNext'), icon: ChevronRightIcon };
  return (
    <>
      <ArrowButton {...previous} disabled={!week.canGoPrevious} onClick={week.goPrevious} />
      <p role="status" className="text-muted-foreground text-[13px]">
        {describeWeekRange(week.weekStart)}
      </p>
      <ArrowButton {...next} disabled={!week.canGoNext} onClick={week.goNext} />
    </>
  );
}

/**
 * Previous and next arrows around the displayed week's date range (announced politely when it
 * changes), then "this week" and a date input that selects the week containing the picked day.
 * Everything is a native control, so Tab, Enter, Space and the browser's date editing work
 * without a mouse.
 */
export function WeekSelector({ week }: { week: SelectedWeek }) {
  return (
    <div
      role="group"
      aria-label={translate('reportsWeekSelectorLabel')}
      className="flex flex-wrap items-center gap-2"
    >
      <WeekArrows week={week} />
      <Button variant="outline" size="sm" onClick={week.goToCurrentWeek}>
        {translate('reportsWeekCurrent')}
      </Button>
      <WeekPicker week={week} />
    </div>
  );
}
