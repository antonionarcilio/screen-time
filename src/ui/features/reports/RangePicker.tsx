import { useState } from 'react';
import {
  validateReportRange,
  type ReportRange,
  type ReportRangePreset,
  type ReportRangeSelection,
} from '@/core/reporting/report-range';
import { translate } from '@/platform/translate';
import { SectionHeaderActions } from '@/ui/components/SectionHeaderActions';
import { SegmentedControl } from '@/ui/components/SegmentedControl';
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

function RangeButtons({ selection, currentDays, onSelect }: RangePickerProps) {
  const options = [
    ...PRESETS.map(({ kind, messageName }) => ({ value: kind, label: translate(messageName) })),
    { value: 'custom', label: translate('reportsRangeCustom') },
  ];
  const choose = (value: string) => {
    const preset = PRESETS.find(({ kind }) => kind === value);
    onSelect(preset ? { kind: preset.kind } : { kind: 'custom', ...currentDays });
  };
  return (
    <SegmentedControl
      label={translate('reportsRangeLabel')}
      value={selection.kind}
      options={options}
      onChange={choose}
    />
  );
}

/**
 * The period switcher goes to the page header, at the right of the title, where the prototype
 * draws it (it renders in place where there is no header); the custom date inputs stay in the
 * body, because they only exist while "Custom" is chosen.
 */
export function RangePicker(props: RangePickerProps) {
  return (
    <>
      <SectionHeaderActions>
        <RangeButtons {...props} />
      </SectionHeaderActions>
      {props.selection.kind === 'custom' && (
        <CustomRangeInputs currentDays={props.currentDays} onSelect={props.onSelect} />
      )}
    </>
  );
}
