import { PlusIcon } from 'lucide-react';
import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { SectionHeaderActions } from '@/ui/components/SectionHeaderActions';
import { Button } from '@/ui/components/ui/button';
import { readyCategories, useCategories } from '@/ui/hooks/use-categories';
import { useMonitoringRules, type MonitoringRulesState } from '@/ui/hooks/use-monitoring-rules';
import { RemoveSiteDialog } from './RemoveSiteDialog';
import { RuleDialog } from './RuleDialog';
import { FieldError } from './RuleTextField';
import { SitesEmptyState } from './SitesEmptyState';
import { SitesTable } from './SitesTable';
import { useSiteDialogs } from './use-site-dialogs';

type SiteDialogs = ReturnType<typeof useSiteDialogs>;

interface SiteDialogViewProps {
  dialogs: SiteDialogs;
  rules: readonly MonitoringRule[];
  categories: readonly Category[];
}

function RemovalDialogView({ dialogs }: { dialogs: SiteDialogs }) {
  const { dialog } = dialogs;
  if (dialog?.kind !== 'remove') return null;
  return (
    <RemoveSiteDialog
      rule={dialog.rule}
      limitCount={dialog.limitCount}
      onConfirm={() => void dialogs.confirmRemoval(dialog.rule)}
      onClose={dialogs.close}
    />
  );
}

function SiteDialogView({ dialogs, rules, categories }: SiteDialogViewProps) {
  const { dialog } = dialogs;
  if (!dialog) return null;
  if (dialog.kind === 'remove') return <RemovalDialogView dialogs={dialogs} />;
  const rule = dialog.kind === 'edit' ? dialog.rule : undefined;
  return (
    <RuleDialog
      key={rule?.id ?? 'add'}
      rule={rule}
      rules={rules}
      categories={categories}
      onClose={dialogs.close}
      onRemove={(removed) => void dialogs.requestRemoval(removed)}
    />
  );
}

function AddSiteButton({ onClick }: { onClick: () => void }) {
  return (
    <SectionHeaderActions>
      <Button onClick={onClick}>
        <PlusIcon aria-hidden="true" />
        {translate('monitoredSitesAddButton')}
      </Button>
    </SectionHeaderActions>
  );
}

function SitesContent(props: { rules: readonly MonitoringRule[]; categories: Category[] }) {
  const dialogs = useSiteDialogs();
  const { rules, categories } = props;
  return (
    <>
      <AddSiteButton onClick={dialogs.openAdd} />
      {rules.length === 0 ? (
        <SitesEmptyState onAdd={dialogs.openAdd} />
      ) : (
        <SitesTable
          rules={rules}
          categories={categories}
          onEdit={dialogs.openEdit}
          onRemove={(rule) => void dialogs.requestRemoval(rule)}
        />
      )}
      <SiteDialogView dialogs={dialogs} rules={rules} categories={categories} />
    </>
  );
}

function SectionBody(props: { state: MonitoringRulesState; categories: Category[] }) {
  const { state, categories } = props;
  if (state.status === 'loading') return <p>{translate('monitoredSitesLoading')}</p>;
  if (state.status === 'failed')
    return (
      <FieldError id="load-error" message={translate('monitoredSitesLoadFailed', [state.detail])} />
    );
  return <SitesContent rules={state.rules} categories={categories} />;
}

/** Options page section where the user decides which sites are recorded. */
export function MonitoredSitesSection() {
  const state = useMonitoringRules();
  const categories = readyCategories(useCategories());
  return <SectionBody state={state} categories={categories} />;
}
