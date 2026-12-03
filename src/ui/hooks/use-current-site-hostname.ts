import { useActiveTabHostname } from './use-active-tab-hostname';

/**
 * Hostname of the tab the popup was opened over, or null for pages that cannot be monitored
 * (browser pages, files, blank tabs) and while it is still being read. The URL is reduced to the
 * hostname immediately and never kept or stored.
 *
 * @example const hostname = useCurrentSiteHostname() // 'facebook.com'
 */
export function useCurrentSiteHostname(): string | null {
  const state = useActiveTabHostname();
  return state.status === 'ready' ? state.hostname : null;
}
