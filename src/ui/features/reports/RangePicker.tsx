import { useState } from 'react';
import {
  validateReportRange,
  type ReportRange,
  type ReportRangePreset,
  type ReportRangeSelection,
} from '@/core/reporting/report-range';
import { translate } from '@/platform/translate';
import { Button } from '@/ui/components/ui/button';
import { Input } from '@/ui/components/ui/input';
import { Label } from '@/ui/components/ui/label';

const PRESETS: { kind: ReportRangePreset; messageName: string }[] = [
  { kind: 'today', messageName: 'reportsRangeToday' },
  { kind: 'yesterday', messageName: 'reportsRangeYesterday' },
  { kind: 'last7Days', messageName: 'reportsRangeLast7Days' },
  { kind: 'last30Days', messageName: 'reportsRangeLast30Days' },
  { kind: 'thisMonth', messageName: 'reportsRangeThisMonth' },
];

interface RangePickerProps {
  selection: ReportRangeSelection;
  /** Days shown in the custom inputs when the user first switches to "Custom". */
  currentDays: ReportRange;
  onSelect: (selection: ReportRangeSelection) => void;
}

function isValidCustomRange(firstDay: string, lastDay: string): boolean {
  try {
    validateReportRange({ firstDay, lastDay });
    return true;
  } catch {
    return false;
  }
}

type DayFieldName = 'firstDay' | 'lastDay';

const DAY_FIELDS: Record<DayFieldName, { id: string; labelName: string }> = {
  firstDay: { id: 'reports-first-day', labelName: 'reportsCustomFirstDay' },
  lastDay: { id: 'reports-last-day', labelName: 'reportsCustomLastDay' },
};

interface DayFieldProps {
  field: DayFieldName;
  value: string;
  invalid: boolean;
  onChange: (field: DayFieldName, value: string) => void;
}

function DayField({ field, value, invalid, onChange }: DayFieldProps) {
  const { id, labelName } = DAY_FIELDS[field];
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id}>{translate(labelName)}</Label>
      <Input
        id={id}
        type="date"
        value={value}
        aria-invalid={invalid}
        onChange={(event) => onChange(field, event.target.value)}
      />
    </div>
  );
}

function useCustomDays(
  currentDays: ReportRange,
  onSelect: (selection: ReportRangeSelection) => void,
) {
  const [days, setDays] = useState(currentDays);
  const change = (field: DayFieldName, value: string) => {
    const next = { ...days, [field]: value };
    setDays(next);
    if (isValidCustomRange(next.firstDay, next.lastDay)) onSelect({ kind: 'custom', ...next });
  };
  return { days, change, valid: isValidCustomRange(days.firstDay, days.lastDay) };
}

function CustomRangeInputs({ currentDays, onSelect }: Omit<RangePickerProps, 'selection'>) {
  const { days, change, valid } = useCustomDays(currentDays, onSelect);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <DayField field="firstDay" value={days.firstDay} invalid={!valid} onChange={change} />
      <DayField field="lastDay" value={days.lastDay} invalid={!valid} onChange={change} />
      {!valid && <InvalidRangeMessage days={days} />}
    </div>
  );
}

function InvalidRangeMessage({ days }: { days: ReportRange }) {
  return (
    <p role="alert" className="text-destructive text-sm">
      {translate('reportsCustomInvalid', [days.firstDay, days.lastDay])}
    </p>
  );
}

function ChoiceButton(props: { pressed: boolean; label: string; onClick: () => void }) {
  return (
    <Button
      variant={props.pressed ? 'default' : 'outline'}
      aria-pressed={props.pressed}
      onClick={props.onClick}
    >
      {props.label}
    </Button>
  );
}

function RangeButtons({ selection, currentDays, onSelect }: RangePickerProps) {
  return (
    <div role="group" aria-label={translate('reportsRangeLabel')} className="flex flex-wrap gap-2">
      {PRESETS.map(({ kind, messageName }) => (
        <ChoiceButton
          key={kind}
          pressed={selection.kind === kind}
          label={translate(messageName)}
          onClick={() => onSelect({ kind })}
        />
      ))}
      <ChoiceButton
        pressed={selection.kind === 'custom'}
        label={translate('reportsRangeCustom')}
        onClick={() => onSelect({ kind: 'custom', ...currentDays })}
      />
    </div>
  );
}

/** Quick range buttons plus the custom date inputs. */
export function RangePicker(props: RangePickerProps) {
  return (
    <div className="flex flex-col gap-3">
      <RangeButtons {...props} />
      {props.selection.kind === 'custom' && (
        <CustomRangeInputs currentDays={props.currentDays} onSelect={props.onSelect} />
      )}
    </div>
  );
}
