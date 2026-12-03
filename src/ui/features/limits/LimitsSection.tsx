import { useMemo } from 'react';
import { translate } from '@/platform/translate';
import { addLimit } from '@/storage/limit-repository';
import { openScreenTimeDatabase, type ScreenTimeDatabase } from '@/storage/database';
import { useLimitUsages, type LimitUsagesState } from '@/ui/hooks/use-limit-usages';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { LimitsEmptyState, NoTargetsEmptyState } from './LimitsEmptyState';
import { LimitTable } from './LimitTable';
import { NewLimitCard } from './NewLimitCard';

interface LimitsSectionProps {
  /** Tests inject an in-memory database; the options page uses the real one. */
  database?: ScreenTimeDatabase;
  /** Tests inject a clock and a time zone; the page uses the real ones. */
  readNow?: () => number;
  timeZone?: string;
}

type ReadyUsages = Extract<LimitUsagesState, { status: 'ready' }>;

function LimitList({ ready }: { ready: ReadyUsages }) {
  if (ready.limits.length === 0) return <LimitsEmptyState {...ready} />;
  return <LimitTable {...ready} />;
}

function LimitsContent({ ready }: { ready: ReadyUsages }) {
  const { limits, rules, categories } = ready;
  if (rules.length === 0 && categories.length === 0) return <NoTargetsEmptyState />;
  return (
    <>
      <NewLimitCard
        limits={limits}
        rules={rules}
        categories={categories}
        onSubmit={async (draft) => void (await addLimit(draft))}
      />
      <LimitList ready={ready} />
    </>
  );
}

function SectionBody({ state }: { state: LimitUsagesState }) {
  if (state.status === 'loading') return <p>{translate('limitsLoading')}</p>;
  if (state.status === 'failed') {
    return <FieldError id="load-error" message={translate('limitsLoadFailed', [state.detail])} />;
  }
  return <LimitsContent ready={state} />;
}

/** Options page section where the user sets daily limits for sites and categories. */
export function LimitsSection(props: LimitsSectionProps) {
  const database = useMemo(() => props.database ?? openScreenTimeDatabase(), [props.database]);
  const timeZone = props.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const state = useLimitUsages(database, props.readNow ?? Date.now, timeZone);
  return (
    <div className="flex flex-col gap-5">
      <SectionBody state={state} />
    </div>
  );
}
