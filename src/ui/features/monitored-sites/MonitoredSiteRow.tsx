import { useState } from 'react';
import { translate } from '@/platform/translate';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import {
  removeMonitoringRule,
  setMonitoringRuleEnabled,
  updateMonitoringRule,
} from '@/storage/monitoring-rule-repository';
import { Button } from '@/ui/components/ui/button';
import { Switch } from '@/ui/components/ui/switch';
import { RuleForm } from './RuleForm';

interface MonitoredSiteRowProps {
  rule: MonitoringRule;
  rules: readonly MonitoringRule[];
}

/** One monitored site: shows it with its controls, or swaps in the edit form. */
export function MonitoredSiteRow({ rule, rules }: MonitoredSiteRowProps) {
  const [editing, setEditing] = useState(false);
  return (
    <li className="py-3">
      {editing ? (
        <EditSiteForm rule={rule} rules={rules} onDone={() => setEditing(false)} />
      ) : (
        <SiteSummary rule={rule} onEdit={() => setEditing(true)} />
      )}
    </li>
  );
}

function EditSiteForm(props: MonitoredSiteRowProps & { onDone: () => void }) {
  const { rule, rules, onDone } = props;
  const save = async (draft: Parameters<typeof updateMonitoringRule>[1]) => {
    await updateMonitoringRule(rule.id, draft);
    onDone();
  };
  return (
    <RuleForm
      rules={rules}
      initialValues={rule}
      ignoredRuleId={rule.id}
      submitMessageName="monitoredSitesSaveButton"
      onSubmit={save}
      onCancel={onDone}
    />
  );
}

function RemoveSiteButton({ rule }: { rule: MonitoringRule }) {
  return (
    <Button
      variant="outline"
      size="sm"
      aria-label={translate('monitoredSitesRemoveAction', [rule.displayName])}
      onClick={() => void removeMonitoringRule(rule.id)}
    >
      {translate('monitoredSitesRemoveButton')}
    </Button>
  );
}

function SiteActions({ rule, onEdit }: { rule: MonitoringRule; onEdit: () => void }) {
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        aria-label={translate('monitoredSitesEditAction', [rule.displayName])}
        onClick={onEdit}
      >
        {translate('monitoredSitesEditButton')}
      </Button>
      <RemoveSiteButton rule={rule} />
    </>
  );
}

function SiteSummary({ rule, onEdit }: { rule: MonitoringRule; onEdit: () => void }) {
  return (
    <div className="flex items-center gap-3">
      <Switch
        checked={rule.enabled}
        aria-label={translate('monitoredSitesToggleAction', [rule.displayName])}
        onCheckedChange={(enabled) => void setMonitoringRuleEnabled(rule.id, enabled)}
      />
      <div className="flex-1">
        <p className="font-medium">{rule.displayName}</p>
        <p className="text-muted-foreground text-sm">{rule.hostnamePattern}</p>
      </div>
      <SiteActions rule={rule} onEdit={onEdit} />
    </div>
  );
}
