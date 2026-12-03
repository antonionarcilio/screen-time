import { useMemo, useState } from 'react';
import { localDayOf } from '@/core/reporting/time-zone-days';
import { openOptionsPage } from '@/platform/options-page';
import { translate } from '@/platform/translate';
import type { LimitOverrideKind } from '@/schemas/limit-override';
import { recordLimitOverride } from '@/storage/limit-override-repository';
import { removeSiteLimit, setSiteAllowance } from '@/storage/site-limit-repository';
import type { PopupActions } from './popup-actions';

export interface PopupActionsState {
  actions: PopupActions;
  /** The message of the last action that failed, or null; cleared by the next action. */
  failure: string | null;
}

function overrideOf(kind: LimitOverrideKind, readNow: () => number, timeZone: string) {
  return (limitId: string) =>
    recordLimitOverride({ limitId, day: localDayOf(readNow(), timeZone), kind });
}

type ReportFailure = (message: string | null) => void;

// Wraps an action so a failure becomes a message and the action resolves to whether it worked.
function guarded<Input extends unknown[]>(
  run: (...input: Input) => Promise<unknown>,
  report: ReportFailure,
) {
  return (...input: Input): Promise<boolean> => {
    report(null);
    return run(...input).then(
      () => true,
      (error: Error) => {
        report(translate('popupActionFailed', [error.message]));
        return false;
      },
    );
  };
}

/**
 * The popup's actions against storage. A failure does not throw into the UI: it is kept as a
 * message the popup shows, and the action resolves to false so a form can tell it did not save.
 *
 * @example const { actions, failure } = usePopupActions(Date.now, 'America/Sao_Paulo')
 */
export function usePopupActions(readNow: () => number, timeZone: string): PopupActionsState {
  const [failure, setFailure] = useState<string | null>(null);
  const actions = useMemo<PopupActions>(
    () => ({
      saveAllowance: guarded(setSiteAllowance, setFailure),
      removeLimit: guarded(removeSiteLimit, setFailure),
      grantExtraMinutes: guarded(overrideOf('extra-minutes', readNow, timeZone), setFailure),
      ignoreForToday: guarded(overrideOf('ignore-for-today', readNow, timeZone), setFailure),
      openOptions: guarded(openOptionsPage, setFailure),
    }),
    [readNow, timeZone],
  );
  return { actions, failure };
}
