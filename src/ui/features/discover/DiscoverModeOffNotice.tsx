import { InfoIcon } from 'lucide-react';
import { translate } from '@/platform/translate';
import { Alert, AlertDescription } from '@/ui/components/ui/alert';

/**
 * Tells the user that sites outside the list are not being observed and where to turn that on.
 * `role="status"` (not the Alert default) because it is a standing explanation, not an error.
 *
 * @example <DiscoverModeOffNotice />
 */
export function DiscoverModeOffNotice() {
  return (
    <Alert role="status" tone="info">
      <InfoIcon aria-hidden="true" />
      <AlertDescription>{translate('discoverModeOff')}</AlertDescription>
    </Alert>
  );
}
