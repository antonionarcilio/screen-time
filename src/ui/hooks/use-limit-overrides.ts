import { useEffect, useState } from 'react';
import type { LimitOverride } from '@/schemas/limit-override';
import { listOverridesOfDay, onLimitOverridesChanged } from '@/storage/limit-override-repository';

export type LimitOverridesState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  | { status: 'ready'; overrides: LimitOverride[] };

/**
 * Live view of the overrides taken on one local day: loads once and reloads whenever local storage
 * reports a change (the block page writes them), and again when the day changes.
 *
 * @example const state = useLimitOverrides('2026-01-15')
 */
export function useLimitOverrides(day: string): LimitOverridesState {
  const [state, setState] = useState<LimitOverridesState>({ status: 'loading' });
  useEffect(() => {
    let active = true;
    const reload = () =>
      listOverridesOfDay(day).then(
        (overrides) => active && setState({ status: 'ready', overrides }),
        (error: Error) => active && setState({ status: 'failed', detail: error.message }),
      );
    void reload();
    const stopListening = onLimitOverridesChanged(reload);
    return () => {
      active = false;
      stopListening();
    };
  }, [day]);
  return state;
}
