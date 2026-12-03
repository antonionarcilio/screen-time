import { GlobeIcon } from 'lucide-react';
import { translate } from '@/platform/translate';
import { EmptyState } from '@/ui/components/EmptyState';
import { Button } from '@/ui/components/ui/button';

/**
 * What the Monitored sites tab shows before any site exists, with the button that adds the first.
 *
 * @example <SitesEmptyState onAdd={openAddDialog} />
 */
export function SitesEmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <EmptyState
      icon={GlobeIcon}
      title={translate('monitoredSitesEmpty')}
      description={translate('monitoredSitesEmptyDescription')}
    >
      <Button size="sm" onClick={onAdd}>
        {translate('monitoredSitesEmptyAction')}
      </Button>
    </EmptyState>
  );
}
