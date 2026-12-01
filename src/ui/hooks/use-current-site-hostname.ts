import { useEffect, useState } from 'react';
import { hostnameFromTrackableUrl } from '@/core/session-tracking/trackable-url';
import { readCurrentTabUrl } from '@/platform/active-tab';

/**
 * Hostname of the tab the popup was opened over, or null for pages that cannot be monitored
 * (browser pages, files, blank tabs). The URL is reduced to the hostname immediately and never
 * kept or stored.
 *
 * @example const hostname = useCurrentSiteHostname() // 'facebook.com'
 */
export function useCurrentSiteHostname(): string | null {
  const [hostname, setHostname] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void readCurrentTabUrl().then((url) => {
      if (active) setHostname(hostnameFromTrackableUrl(url));
    });
    return () => {
      active = false;
    };
  }, []);
  return hostname;
}
