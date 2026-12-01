import { openOptionsPage } from '@/platform/options-page';
import { translate } from '@/platform/translate';
import type { ScreenTimeDatabase } from '@/storage/database';
import { Button } from '@/ui/components/ui/button';
import { useTodaySummary, type TodaySummaryState } from '@/ui/hooks/use-today-summary';
import { AddCurrentSite } from './AddCurrentSite';
import { TodayTotals } from './TodayTotals';

interface PopupPageProps {
  database: ScreenTimeDatabase;
  /** Clock reading; injectable so tests control "now". */
  readNow?: () => number;
}

type ReadyState = Extract<TodaySummaryState, { status: 'ready' }>;

function ReadyBody({ state }: { state: ReadyState }) {
  const emptyMessage = state.rules.length === 0 ? 'popupEmptyNoRules' : 'popupEmptyNoData';
  const hasTime = state.summary.totalMilliseconds > 0;
  return (
    <>
      {hasTime ? (
        <TodayTotals summary={state.summary} />
      ) : (
        <p className="text-muted-foreground text-sm">{translate(emptyMessage)}</p>
      )}
      <AddCurrentSite rules={state.rules} />
    </>
  );
}

function PopupBody({ state }: { state: TodaySummaryState }) {
  if (state.status === 'loading') return null;
  if (state.status === 'ready') return <ReadyBody state={state} />;
  return (
    <p role="alert" className="text-destructive text-sm">
      {translate('popupLoadFailed', [state.detail])}
    </p>
  );
}

/** The toolbar popup: today's monitored time, top sites, and the way to the full page. */
export function PopupPage({ database, readNow = Date.now }: PopupPageProps) {
  const state = useTodaySummary(database, readNow);
  return (
    <main className="flex flex-col gap-4 p-1">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-semibold">{translate('popupTitle')}</h1>
        <Button variant="outline" size="sm" onClick={() => void openOptionsPage()}>
          {translate('popupOpenFullPage')}
        </Button>
      </header>
      <PopupBody state={state} />
    </main>
  );
}
