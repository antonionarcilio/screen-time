import { useEffect, useState } from 'react';
import type { OpenInterval } from '@/schemas/tracking-state';
import { loadTrackingState, onTrackingStateChanged } from '@/storage/tracking-state-repository';

export type OpenIntervalState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  | { status: 'ready'; openInterval: OpenInterval | null };

/**
 * Live view of the interval in progress, read from the persisted tracking state (session
 * storage) and refreshed whenever the background worker rewrites it.
 *
 * @example const state = useOpenInterval(); if (state.status === 'ready') state.openInterval
 */
export function useOpenInterval(): OpenIntervalState {
  const [state, setState] = useState<OpenIntervalState>({ status: 'loading' });
  useEffect(() => {
    let active = true;
    const reload = () =>
      loadTrackingState().then(
        ({ openInterval }) => active && setState({ status: 'ready', openInterval }),
        (error: Error) => active && setState({ status: 'failed', detail: error.message }),
      );
    void reload();
    const stopListening = onTrackingStateChanged(reload);
    return () => {
      active = false;
      stopListening();
    };
  }, []);
  return state;
}
