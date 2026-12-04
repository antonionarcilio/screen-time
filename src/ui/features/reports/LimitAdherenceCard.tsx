import type {
  AdherenceDayState,
  LimitAdherence,
  LimitAdherenceRow,
} from '@/core/limits/limit-adherence';
import { translate } from '@/platform/translate';
import { translateDuration, translateReportDuration } from '@/ui/lib/translate-duration';
import { cn } from '@/ui/lib/utils';
import { ReportCard } from './ReportCard';
import { ReportCardHeader } from './ReportCardHeader';

const MINUTE = 60_000;
const NOT_AVAILABLE = '—';
const MINUTES_PER_HOUR = 60;

// Same order as the legend under the table.
const STATE_STYLES: Record<AdherenceDayState, { color: string; messageName: string }> = {
  within: { color: 'var(--category-green)', messageName: 'reportsAdherenceWithin' },
  reached: { color: 'var(--category-amber)', messageName: 'reportsAdherenceReached' },
  'reached-extra': { color: 'var(--destructive)', messageName: 'reportsAdherenceReachedExtra' },
  unused: { color: 'var(--border)', messageName: 'reportsAdherenceUnused' },
};
const LEGEND_ORDER: AdherenceDayState[] = ['within', 'reached', 'reached-extra', 'unused'];

const ROW_GRID =
  'grid grid-cols-[minmax(0,1.5fr)_minmax(0,0.6fr)_minmax(0,0.8fr)_minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,0.9fr)_minmax(0,0.8fr)] items-center gap-3';

function formatMinuteOfDay(minuteOfDay: number | null): string {
  if (minuteOfDay === null) return NOT_AVAILABLE;
  const rounded = Math.round(minuteOfDay);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(Math.floor(rounded / MINUTES_PER_HOUR))}:${pad(rounded % MINUTES_PER_HOUR)}`;
}

function formatAllowance(minutes: number): string {
  return translateDuration(minutes * MINUTE);
}

function DaySquares({ states }: { states: AdherenceDayState[] }) {
  return (
    <span className="flex gap-1">
      {states.map((state, index) => (
        <span
          key={index}
          title={translate(STATE_STYLES[state].messageName)}
          className="size-4 rounded-[3px]"
          style={{ backgroundColor: STATE_STYLES[state].color }}
        />
      ))}
    </span>
  );
}

function StatusPill({ status }: { status: 'within' | 'reached' | 'none' }) {
  const styles = {
    within: 'bg-feedback-success-soft text-category-deep',
    reached: 'bg-feedback-warning-bg text-feedback-warning-text-strong',
    none: 'bg-muted text-muted-foreground',
  };
  const names = {
    within: 'reportsAdherenceStatusWithin',
    reached: 'reportsAdherenceStatusReached',
    none: 'reportsAdherenceStatusNone',
  };
  return (
    <span className="flex">
      <span className={cn('rounded-sm px-2 py-[3px] text-[11px] font-semibold', styles[status])}>
        {translate(names[status])}
      </span>
    </span>
  );
}

function TargetCell({ name, kindMessage }: { name: string; kindMessage: string }) {
  return (
    <span className="flex min-w-0 flex-col gap-px">
      <span className="truncate text-xs font-medium">{name}</span>
      <span className="text-muted-foreground text-[11px]">{translate(kindMessage)}</span>
    </span>
  );
}

function LimitRow({ row }: { row: LimitAdherenceRow }) {
  const kindMessage =
    row.targetKind === 'rule' ? 'reportsAdherenceKindSite' : 'reportsAdherenceKindCategory';
  return (
    <li className={cn(ROW_GRID, 'border-b py-2.5 text-xs')}>
      <TargetCell name={row.targetName} kindMessage={kindMessage} />
      <span>{formatAllowance(row.allowanceMinutes)}</span>
      <span>{translateReportDuration(row.averageUsedMilliseconds)}</span>
      <DaySquares states={row.dayStates} />
      <span>{formatMinuteOfDay(row.averageReachedMinuteOfDay)}</span>
      <span>
        {row.extraMinutes === 0
          ? '0'
          : translate('reportsExtraMinutesValue', [String(row.extraMinutes)])}
      </span>
      <StatusPill status={row.status} />
    </li>
  );
}

function UnlimitedRow({ site }: { site: NonNullable<LimitAdherence['unlimitedSite']> }) {
  return (
    <li className={cn(ROW_GRID, 'border-b py-2.5 text-xs')}>
      <TargetCell name={site.name} kindMessage="reportsAdherenceKindSite" />
      <span>{NOT_AVAILABLE}</span>
      <span>{translateReportDuration(site.averageUsedMilliseconds)}</span>
      <span className="flex gap-1">
        {Array.from({ length: 7 }, (_, index) => (
          <span key={index} className="bg-muted size-4 rounded-[3px]" />
        ))}
      </span>
      <span>{NOT_AVAILABLE}</span>
      <span>0</span>
      <StatusPill status="none" />
    </li>
  );
}

function TableHead() {
  const names = [
    'reportsAdherenceColumnTarget',
    'reportsAdherenceColumnLimit',
    'reportsAdherenceColumnAverage',
    'reportsAdherenceColumnDays',
    'reportsAdherenceColumnReachedAt',
    'reportsAdherenceColumnExtra',
    'reportsAdherenceColumnStatus',
  ];
  return (
    <div className={cn(ROW_GRID, 'text-muted-foreground border-b py-1.5 text-[11px] font-medium')}>
      {names.map((name) => (
        <span key={name}>{translate(name)}</span>
      ))}
    </div>
  );
}

function Legend() {
  return (
    <ul className="text-muted-foreground flex flex-wrap gap-[18px] text-[11px]">
      {LEGEND_ORDER.map((state) => (
        <li key={state} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-3 rounded-[3px]"
            style={{ backgroundColor: STATE_STYLES[state].color }}
          />
          {translate(STATE_STYLES[state].messageName)}
        </li>
      ))}
    </ul>
  );
}

function Score({ adherence }: { adherence: LimitAdherence }) {
  const percent = Math.round((adherence.daysWithinLimit / adherence.limitDays) * 100);
  return (
    <span className="bg-feedback-success-soft text-category-deep rounded-sm px-2 py-[3px] text-[11px] font-semibold">
      {translate('reportsAdherenceScore', [
        String(adherence.daysWithinLimit),
        String(adherence.limitDays),
        String(percent),
      ])}
    </span>
  );
}

function AdherenceTable({ adherence }: { adherence: LimitAdherence }) {
  return (
    <>
      <TableHead />
      <ul aria-label={translate('reportsAdherenceTitle')}>
        {adherence.rows.map((row) => (
          <LimitRow key={row.limitId} row={row} />
        ))}
        {adherence.unlimitedSite && <UnlimitedRow site={adherence.unlimitedSite} />}
      </ul>
      <Legend />
    </>
  );
}

/**
 * "Limit adherence": per enabled limit its allowance, mean usage, the state of each of the last
 * seven days, the mean time it ran out, the extra minutes taken and where it stands today; the
 * most used site with no limit closes the table. Days before today are judged against the limits
 * as they are now (limits keep no history).
 */
export function LimitAdherenceCard({ adherence }: { adherence: LimitAdherence | null }) {
  const shown = adherence !== null && adherence.rows.length > 0 ? adherence : null;
  return (
    <ReportCard labelledBy="reports-adherence-title" className="gap-3">
      <ReportCardHeader
        id="reports-adherence-title"
        title={translate('reportsAdherenceTitle')}
        subtitle={translate('reportsAdherenceSubtitle')}
        aside={shown ? <Score adherence={shown} /> : undefined}
      />
      {shown ? (
        <AdherenceTable adherence={shown} />
      ) : (
        <p className="text-muted-foreground text-xs">{translate('reportsAdherenceEmpty')}</p>
      )}
    </ReportCard>
  );
}
