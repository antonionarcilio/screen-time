import { useState } from 'react';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import type { ScreenTimeDatabase } from '@/storage/database';
import { removeMonitoredSite } from '@/storage/monitored-site-removal';

/** Which dialog of the Monitored sites tab is open, if any. */
export type SiteDialog =
  | { kind: 'add' }
  | { kind: 'edit'; rule: MonitoringRule }
  | { kind: 'remove'; rule: MonitoringRule };

type SetDialog = (dialog: SiteDialog | null) => void;

// Every removal is confirmed first: the dialog asks whether the recorded history stays.
function useSiteRemoval(database: ScreenTimeDatabase, setDialog: SetDialog) {
  const confirmRemoval = async (rule: MonitoringRule, options: { keepHistory: boolean }) => {
    await removeMonitoredSite(database, rule.id, options);
    setDialog(null);
  };
  const requestRemoval = (rule: MonitoringRule) => setDialog({ kind: 'remove', rule });
  return { requestRemoval, confirmRemoval };
}

/**
 * Open/close state of the add, edit and remove dialogs of the Monitored sites tab.
 *
 * @example const { dialog, openAdd, requestRemoval, close } = useSiteDialogs(database);
 */
export function useSiteDialogs(database: ScreenTimeDatabase) {
  const [dialog, setDialog] = useState<SiteDialog | null>(null);
  return {
    dialog,
    close: () => setDialog(null),
    openAdd: () => setDialog({ kind: 'add' }),
    openEdit: (rule: MonitoringRule) => setDialog({ kind: 'edit', rule }),
    ...useSiteRemoval(database, setDialog),
  };
}
