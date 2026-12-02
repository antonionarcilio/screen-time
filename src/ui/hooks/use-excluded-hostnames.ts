import { useEffect, useState } from 'react';
import {
  listExcludedHostnames,
  onExcludedHostnamesChanged,
} from '@/storage/exclusion-list-repository';

export type ExcludedHostnamesState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  | { status: 'ready'; hostnames: string[] };

/**
 * Live view of the stored exclusion list: loads once and reloads whenever local storage reports a
 * change, so edits made elsewhere show up without a refresh.
 *
 * @example const state = useExcludedHostnames(); if (state.status === 'ready') state.hostnames
 */
export function useExcludedHostnames(): ExcludedHostnamesState {
  const [state, setState] = useState<ExcludedHostnamesState>({ status: 'loading' });
  useEffect(() => {
    let active = true;
    const reload = () =>
      listExcludedHostnames().then(
        (hostnames) => active && setState({ status: 'ready', hostnames }),
        (error: Error) => active && setState({ status: 'failed', detail: error.message }),
      );
    void reload();
    const stopListening = onExcludedHostnamesChanged(reload);
    return () => {
      active = false;
      stopListening();
    };
  }, []);
  return state;
}
