import { useMemo, useState } from 'react';
import { PlusIcon } from 'lucide-react';
import {
  ALL_CATEGORIES,
  filterMonitoredSites,
  type SiteFilter,
} from '@/core/monitoring-rules/site-filter';
import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { openScreenTimeDatabase, type ScreenTimeDatabase } from '@/storage/database';
import { SectionHeaderActions } from '@/ui/components/SectionHeaderActions';
import { Button } from '@/ui/components/ui/button';
import { readyCategories, useCategories } from '@/ui/hooks/use-categories';
import { useMonitoringRules, type MonitoringRulesState } from '@/ui/hooks/use-monitoring-rules';
import { RemoveSiteDialog } from './RemoveSiteDialog';
import { RuleDialog } from './RuleDialog';
import { FieldError } from './RuleTextField';
import { SitesEmptyState } from './SitesEmptyState';
import { SitesTable } from './SitesTable';
import { SitesToolbar } from './SitesToolbar';
import { useSiteDialogs } from './use-site-dialogs';
import { PROTOTYPE_BUTTON_CLASS_NAME } from './field-classes';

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
      onConfirm={(options) => void dialogs.confirmRemoval(dialog.rule, options)}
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
      onRemove={dialogs.requestRemoval}
    />
  );
}

function AddSiteButton({ onClick }: { onClick: () => void }) {
  return (
    <SectionHeaderActions>
      <Button className={PROTOTYPE_BUTTON_CLASS_NAME} onClick={onClick}>
        <PlusIcon aria-hidden="true" />
        {translate('monitoredSitesAddButton')}
      </Button>
    </SectionHeaderActions>
  );
}

const NO_FILTER: SiteFilter = { query: '', category: ALL_CATEGORIES };

function useVisibleRules(rules: readonly MonitoringRule[], categories: readonly Category[]) {
  const [filter, setFilter] = useState(NO_FILTER);
  const visibleRules = useMemo(() => {
    const knownCategoryIds = categories.map((category) => category.id);
    return filterMonitoredSites(rules, knownCategoryIds, filter);
  }, [rules, categories, filter]);
  return { filter, setFilter, visibleRules };
}

function SitesList(props: SitesContentProps & { dialogs: SiteDialogs }) {
  const { rules, categories, dialogs } = props;
  const { filter, setFilter, visibleRules } = useVisibleRules(rules, categories);
  return (
    <div className="flex flex-col gap-5">
      <SitesToolbar filter={filter} categories={categories} onChange={setFilter} />
      <SitesTable
        rules={visibleRules}
        categories={categories}
        onEdit={dialogs.openEdit}
        onRemove={dialogs.requestRemoval}
      />
    </div>
  );
}

interface SitesContentProps {
  rules: readonly MonitoringRule[];
  categories: Category[];
  database: ScreenTimeDatabase;
}

function SitesContent(props: SitesContentProps) {
  const dialogs = useSiteDialogs(props.database);
  const { rules, categories } = props;
  return (
    <>
      <AddSiteButton onClick={dialogs.openAdd} />
      {rules.length === 0 ? (
        <SitesEmptyState onAdd={dialogs.openAdd} />
      ) : (
        <SitesList {...props} dialogs={dialogs} />
      )}
      <SiteDialogView dialogs={dialogs} rules={rules} categories={categories} />
    </>
  );
}

function SectionBody(props: {
  state: MonitoringRulesState;
  categories: Category[];
  database: ScreenTimeDatabase;
}) {
  const { state, categories, database } = props;
  if (state.status === 'loading') return <p>{translate('monitoredSitesLoading')}</p>;
  if (state.status === 'failed')
    return (
      <FieldError id="load-error" message={translate('monitoredSitesLoadFailed', [state.detail])} />
    );
  return <SitesContent rules={state.rules} categories={categories} database={database} />;
}

/**
 * Options page section where the user decides which sites are recorded. It needs the database only
 * to delete a site's recorded history when the user asks for it.
 */
export function MonitoredSitesSection({ database }: { database?: ScreenTimeDatabase }) {
  const state = useMonitoringRules();
  const categories = readyCategories(useCategories());
  // Opened once per page, like the other sections; tests inject an in-memory database.
  const activeDatabase = useMemo(() => database ?? openScreenTimeDatabase(), [database]);
  return <SectionBody state={state} categories={categories} database={activeDatabase} />;
}
