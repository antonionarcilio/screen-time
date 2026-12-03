import { useEffect, useState } from 'react';
import { hostnameFromTrackableUrl } from '@/core/session-tracking/trackable-url';
import { readCurrentTabUrl } from '@/platform/active-tab';

export type ActiveTabHostnameState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  | { status: 'ready'; hostname: string | null };

/**
 * Hostname of the tab the popup was opened over, with an explicit loading state so a caller can
 * tell "not read yet" from "no monitorable tab" (browser pages, files, blank tabs: null). The URL
 * is reduced to the hostname immediately and never kept or stored.
 *
 * @example const state = useActiveTabHostname(); if (state.status === 'ready') state.hostname
 */
export function useActiveTabHostname(): ActiveTabHostnameState {
  const [state, setState] = useState<ActiveTabHostnameState>({ status: 'loading' });
  useEffect(() => {
    let active = true;
    readCurrentTabUrl().then(
      (url) => active && setState({ status: 'ready', hostname: hostnameFromTrackableUrl(url) }),
      (error: Error) => active && setState({ status: 'failed', detail: error.message }),
    );
    return () => {
      active = false;
    };
  }, []);
  return state;
}
