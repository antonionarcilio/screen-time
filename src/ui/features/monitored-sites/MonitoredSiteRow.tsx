import { useState } from 'react';
import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import {
  removeMonitoringRule,
  setMonitoringRuleEnabled,
  updateMonitoringRule,
} from '@/storage/monitoring-rule-repository';
import { Button } from '@/ui/components/ui/button';
import { Switch } from '@/ui/components/ui/switch';
import { RemoveTargetButton } from '@/ui/features/limits/RemoveTargetButton';
import { RuleForm } from './RuleForm';

interface MonitoredSiteRowProps {
  rule: MonitoringRule;
  rules: readonly MonitoringRule[];
  categories: readonly Category[];
}

/** One monitored site: shows it with its controls, or swaps in the edit form. */
export function MonitoredSiteRow({ rule, rules, categories }: MonitoredSiteRowProps) {
  const [editing, setEditing] = useState(false);
  return (
    <li className="py-3">
      {editing ? (
        <EditSiteForm
          rule={rule}
          rules={rules}
          categories={categories}
          onDone={() => setEditing(false)}
        />
      ) : (
        <SiteSummary rule={rule} categories={categories} onEdit={() => setEditing(true)} />
      )}
    </li>
  );
}

function EditSiteForm(props: MonitoredSiteRowProps & { onDone: () => void }) {
  const { rule, rules, categories, onDone } = props;
  const save = async (draft: Parameters<typeof updateMonitoringRule>[1]) => {
    await updateMonitoringRule(rule.id, draft);
    onDone();
  };
  return (
    <RuleForm
      rules={rules}
      categories={categories}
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
    <RemoveTargetButton
      target={{ kind: 'rule', id: rule.id }}
      targetName={rule.displayName}
      buttonLabelMessageName="monitoredSitesRemoveButton"
      ariaLabel={translate('monitoredSitesRemoveAction', [rule.displayName])}
      onRemove={() => void removeMonitoringRule(rule.id)}
    />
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

interface SiteSummaryProps {
  rule: MonitoringRule;
  categories: readonly Category[];
  onEdit: () => void;
}

function SiteSummary({ rule, categories, onEdit }: SiteSummaryProps) {
  const category = categories.find((candidate) => candidate.id === rule.categoryId);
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
        <CategoryBadge category={category} />
      </div>
      <SiteActions rule={rule} onEdit={onEdit} />
    </div>
  );
}

function CategoryBadge({ category }: { category: Category | undefined }) {
  return (
    <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
      <span
        aria-hidden="true"
        className="size-2.5 rounded-full border"
        style={{ backgroundColor: category?.color ?? 'transparent' }}
      />
      {category?.name ?? translate('categoryUncategorized')}
    </p>
  );
}
