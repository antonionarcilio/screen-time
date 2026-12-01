import { useEffect, useState } from 'react';
import type { Limit } from '@/schemas/limit';
import { listLimits, onLimitsChanged } from '@/storage/limit-repository';

export type LimitsState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  | { status: 'ready'; limits: Limit[] };

/**
 * Live view of the stored limits: loads once and reloads whenever local storage reports a change,
 * so edits made in another tab (or limits removed with their site) show up without a refresh.
 *
 * @example const state = useLimits(); if (state.status === 'ready') state.limits
 */
export function useLimits(): LimitsState {
  const [state, setState] = useState<LimitsState>({ status: 'loading' });
  useEffect(() => {
    let active = true;
    const reload = () =>
      listLimits().then(
        (limits) => active && setState({ status: 'ready', limits }),
        (error: Error) => active && setState({ status: 'failed', detail: error.message }),
      );
    void reload();
    const stopListening = onLimitsChanged(reload);
    return () => {
      active = false;
      stopListening();
    };
  }, []);
  return state;
}
