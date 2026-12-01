import { useMemo } from 'react';
import { limitDayBounds } from '@/core/limits/limit-usage';
import { localDayOf } from '@/core/reporting/time-zone-days';
import { readLocalTimeZone } from '@/platform/time-zone';
import { translate } from '@/platform/translate';
import { openScreenTimeDatabase, type ScreenTimeDatabase } from '@/storage/database';
import { useClockTick } from '@/ui/hooks/use-clock-tick';
import { useLimitUsages, type LimitUsagesState } from '@/ui/hooks/use-limit-usages';
import { LimitBlockedFacts } from './LimitBlockedFacts';
import { findBlockingLimit } from './find-blocking-limit';

interface LimitBlockedPageProps {
  /** From the page address; null when the address carries none. */
  limitId: string | null;
  /** Tests inject an in-memory database; the page uses the real one. */
  database?: ScreenTimeDatabase;
  /** Tests inject a clock and a time zone; the page uses the real ones. */
  readNow?: () => number;
  timeZone?: string;
}

function Message({ messageName, detail }: { messageName: string; detail?: string }) {
  return <p>{translate(messageName, detail === undefined ? [] : [detail])}</p>;
}

function PageContent(props: { state: LimitUsagesState; limitId: string | null; resetDay: string }) {
  const { state, limitId, resetDay } = props;
  if (state.status === 'loading') return <Message messageName="limitBlockedLoading" />;
  if (state.status === 'failed') {
    return <Message messageName="limitBlockedLoadFailed" detail={state.detail} />;
  }
  const blocking = findBlockingLimit(state, limitId);
  if (blocking === null) return <Message messageName="limitBlockedUnknown" />;
  return <LimitBlockedFacts blocking={blocking} resetDay={resetDay} />;
}

/**
 * The page a tab is sent to when its site's daily limit is used up: which limit was reached, the
 * allowance, today's usage and when it resets. It only shows information for now (no exits). It is
 * an extension page, not http, so the tracker never counts time on it.
 */
export function LimitBlockedPage(props: LimitBlockedPageProps) {
  const database = useMemo(() => props.database ?? openScreenTimeDatabase(), [props.database]);
  const timeZone = props.timeZone ?? readLocalTimeZone();
  const readNow = props.readNow ?? Date.now;
  const state = useLimitUsages(database, readNow, timeZone);
  const now = useClockTick(readNow);
  const resetDay = localDayOf(limitDayBounds(now, timeZone).end, timeZone);
  return (
    <main
      aria-labelledby="limit-blocked-heading"
      className="mx-auto flex max-w-xl flex-col gap-4 p-6"
    >
      <h1 id="limit-blocked-heading" className="text-2xl font-semibold">
        {translate('limitBlockedHeading')}
      </h1>
      <PageContent state={state} limitId={props.limitId} resetDay={resetDay} />
    </main>
  );
}
