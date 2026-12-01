import { useState } from 'react';
import { translate } from '@/platform/translate';
import type { ScreenTimeDatabase } from '@/storage/database';
import { deleteAllIntervals, deleteIntervalsOlderThan } from '@/storage/interval-deletion';
import { checkRetentionDaysInput } from './check-retention-days-input';

/** The deletion the user asked for and has not confirmed yet. */
export type PendingDeletion = { kind: 'all' } | { kind: 'older'; days: number };

export type DeleteOutcome =
  { kind: 'none' } | { kind: 'done'; count: number } | { kind: 'error'; message: string };

async function runDeletion(
  database: ScreenTimeDatabase,
  pending: PendingDeletion,
): Promise<DeleteOutcome> {
  try {
    const count =
      pending.kind === 'all'
        ? await deleteAllIntervals(database)
        : await deleteIntervalsOlderThan(database, pending.days, Date.now());
    return { kind: 'done', count };
  } catch (error) {
    return { kind: 'error', message: translate('dataDeleteFailed', [(error as Error).message]) };
  }
}

/** What the panel shows: a deletion waiting for confirmation, and the result of the last one. */
interface DeleteFlowState {
  pending: PendingDeletion | undefined;
  outcome: DeleteOutcome;
}

// An invalid number of days never reaches the confirmation step: the user fixes it first.
function planDeleteFlowState(typedDays: string): DeleteFlowState {
  const check = checkRetentionDaysInput(typedDays);
  if (!check.success) {
    return { pending: undefined, outcome: { kind: 'error', message: check.message } };
  }
  return { pending: { kind: 'older', days: check.days }, outcome: { kind: 'none' } };
}

/**
 * Request, then confirm: `requestAll` and `requestOlder` only record what the user asked for;
 * nothing is deleted until `confirm`, so a stray click can never destroy data.
 */
export function useDeleteFlow(database: ScreenTimeDatabase) {
  const [state, setState] = useState<DeleteFlowState>({
    pending: undefined,
    outcome: { kind: 'none' },
  });

  async function confirm() {
    if (!state.pending) return;
    const executed = state.pending;
    setState({ pending: undefined, outcome: { kind: 'none' } });
    setState({ pending: undefined, outcome: await runDeletion(database, executed) });
  }

  return {
    ...state,
    confirm,
    requestAll: () => setState({ pending: { kind: 'all' }, outcome: { kind: 'none' } }),
    requestOlder: (typedDays: string) => setState(planDeleteFlowState(typedDays)),
    cancel: () => setState({ pending: undefined, outcome: { kind: 'none' } }),
  };
}
