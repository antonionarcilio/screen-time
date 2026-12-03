import { HourglassIcon } from 'lucide-react';
import { useMemo } from 'react';
import { limitDayBounds } from '@/core/limits/limit-usage';
import { localDayOf } from '@/core/reporting/time-zone-days';
import { readLocalTimeZone } from '@/platform/time-zone';
import { translate } from '@/platform/translate';
import { openScreenTimeDatabase, type ScreenTimeDatabase } from '@/storage/database';
import { useClockTick } from '@/ui/hooks/use-clock-tick';
import { useLimitUsages, type LimitUsagesState } from '@/ui/hooks/use-limit-usages';
import { LimitBlockedExits } from './LimitBlockedExits';
import { LimitBlockedFacts } from './LimitBlockedFacts';
import { findBlockingLimit, type BlockingLimit } from './find-blocking-limit';
import { useLimitExit, type LimitExitContext } from './use-limit-exit';

interface LimitBlockedPageProps {
  /** From the page address; null when the address carries none. */
  limitId: string | null;
  /** Tests inject an in-memory database; the page uses the real one. */
  database?: ScreenTimeDatabase;
  /** Tests inject a clock and a time zone; the page uses the real ones. */
  readNow?: () => number;
  timeZone?: string;
  /** From the page address (`address` parameter); only read, never stored. */
  originalAddress?: string | null;
  /** Tests inject it; the page replaces itself in the tab so Back does not return to the block. */
  navigate?: (address: string) => void;
}

function Message({ messageName, detail }: { messageName: string; detail?: string }) {
  return (
    <p className="text-muted-foreground text-center text-sm">
      {translate(messageName, detail === undefined ? [] : [detail])}
    </p>
  );
}

interface PageContentProps {
  state: LimitUsagesState;
  limitId: string | null;
  resetDay: string;
  exit: Omit<LimitExitContext, 'blocking'>;
}

function Exits({ blocking, exit }: { blocking: BlockingLimit; exit: PageContentProps['exit'] }) {
  const { choose, pending, failure } = useLimitExit({ ...exit, blocking });
  if (blocking.limit.mode === 'hard') return null;
  return (
    <>
      <LimitBlockedExits
        extraMinutes={blocking.limit.extraMinutes}
        disabled={pending}
        onChoose={choose}
      />
      {failure !== null && <p role="alert">{translate('limitBlockedExitFailed', [failure])}</p>}
    </>
  );
}

function PageContent(props: PageContentProps) {
  const { state, limitId, resetDay } = props;
  if (state.status === 'loading') return <Message messageName="limitBlockedLoading" />;
  if (state.status === 'failed') {
    return <Message messageName="limitBlockedLoadFailed" detail={state.detail} />;
  }
  const blocking = findBlockingLimit(state, limitId);
  if (blocking === null) return <Message messageName="limitBlockedUnknown" />;
  return (
    <>
      <LimitBlockedFacts blocking={blocking} resetDay={resetDay} />
      <Exits blocking={blocking} exit={props.exit} />
    </>
  );
}

function BlockedHeader() {
  return (
    <>
      <span className="bg-feedback-success-soft text-primary flex size-16 items-center justify-center rounded-full">
        <HourglassIcon aria-hidden="true" className="size-7" />
      </span>
      <h1 id="limit-blocked-heading" className="text-[28px] font-semibold tracking-[-0.4px]">
        {translate('limitBlockedHeading')}
      </h1>
    </>
  );
}

function replaceCurrentAddress(address: string): void {
  window.location.replace(address);
}

function exitContextOf(props: LimitBlockedPageProps, readNow: () => number, timeZone: string) {
  return {
    originalAddress: props.originalAddress ?? null,
    readNow,
    timeZone,
    navigate: props.navigate ?? replaceCurrentAddress,
  };
}

/**
 * The page a tab is sent to when its site's daily limit is used up: which limit was reached, the
 * allowance, today's usage and when it resets. A soft limit offers "more N minutes" and "ignore for
 * today" and returns the tab to the page it was on; a hard one has no exits. It is an extension
 * page, not http, so the tracker never counts time on it.
 */
export function LimitBlockedPage(props: LimitBlockedPageProps) {
  const database = useMemo(() => props.database ?? openScreenTimeDatabase(), [props.database]);
  const timeZone = props.timeZone ?? readLocalTimeZone();
  const readNow = props.readNow ?? Date.now;
  const state = useLimitUsages(database, readNow, timeZone);
  const now = useClockTick(readNow);
  const resetDay = localDayOf(limitDayBounds(now, timeZone).end, timeZone);
  const exit = exitContextOf(props, readNow, timeZone);
  return (
    <main
      aria-labelledby="limit-blocked-heading"
      className="mx-auto flex min-h-screen max-w-[440px] flex-col items-center justify-center gap-5 p-6"
    >
      <BlockedHeader />
      <PageContent state={state} limitId={props.limitId} resetDay={resetDay} exit={exit} />
    </main>
  );
}
