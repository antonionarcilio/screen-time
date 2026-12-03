import { useState } from 'react';
import { limitsOfTarget } from '@/core/limits/limit-targets';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { listLimits } from '@/storage/limit-repository';
import { removeMonitoringRule } from '@/storage/monitoring-rule-repository';

/** Which dialog of the Monitored sites tab is open, if any. */
export type SiteDialog =
  | { kind: 'add' }
  | { kind: 'edit'; rule: MonitoringRule }
  | { kind: 'remove'; rule: MonitoringRule; limitCount: number };

type SetDialog = (dialog: SiteDialog | null) => void;

// Removing a site also deletes its limits, so the count is read at click time, never from a stale
// view: with none the site goes at once, otherwise the remove dialog states how many go with it.
function useSiteRemoval(setDialog: SetDialog) {
  const confirmRemoval = async (rule: MonitoringRule) => {
    await removeMonitoringRule(rule.id);
    setDialog(null);
  };
  const requestRemoval = async (rule: MonitoringRule) => {
    const limits = await listLimits();
    const limitCount = limitsOfTarget(limits, { kind: 'rule', id: rule.id }).length;
    if (limitCount === 0) return confirmRemoval(rule);
    setDialog({ kind: 'remove', rule, limitCount });
  };
  return { requestRemoval, confirmRemoval };
}

/**
 * Open/close state of the add, edit and remove dialogs of the Monitored sites tab.
 *
 * @example const { dialog, openAdd, requestRemoval, close } = useSiteDialogs();
 */
export function useSiteDialogs() {
  const [dialog, setDialog] = useState<SiteDialog | null>(null);
  return {
    dialog,
    close: () => setDialog(null),
    openAdd: () => setDialog({ kind: 'add' }),
    openEdit: (rule: MonitoringRule) => setDialog({ kind: 'edit', rule }),
    ...useSiteRemoval(setDialog),
  };
}
