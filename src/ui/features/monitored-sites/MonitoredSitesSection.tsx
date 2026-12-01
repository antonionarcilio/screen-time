import { translate } from '@/platform/translate';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { addMonitoringRule } from '@/storage/monitoring-rule-repository';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/ui/components/ui/card';
import { useMonitoringRules, type MonitoringRulesState } from '@/ui/hooks/use-monitoring-rules';
import { MonitoredSiteRow } from './MonitoredSiteRow';
import { RuleForm } from './RuleForm';
import { FieldError } from './RuleTextField';

const NEW_RULE_VALUES = { hostnamePattern: '', displayName: '', enabled: true };

function RuleList({ rules }: { rules: MonitoringRule[] }) {
  if (rules.length === 0) {
    return <p className="text-muted-foreground text-sm">{translate('monitoredSitesEmpty')}</p>;
  }
  return (
    <ul className="divide-y">
      {rules.map((rule) => (
        <MonitoredSiteRow key={rule.id} rule={rule} rules={rules} />
      ))}
    </ul>
  );
}

function SectionBody({ state }: { state: MonitoringRulesState }) {
  if (state.status === 'loading') return <p>{translate('monitoredSitesLoading')}</p>;
  if (state.status === 'failed')
    return (
      <FieldError id="load-error" message={translate('monitoredSitesLoadFailed', [state.detail])} />
    );
  return (
    <>
      <RuleForm
        rules={state.rules}
        initialValues={NEW_RULE_VALUES}
        submitMessageName="monitoredSitesAddButton"
        onSubmit={async (draft) => void (await addMonitoringRule(draft))}
      />
      <RuleList rules={state.rules} />
    </>
  );
}

/** Options page section where the user decides which sites are recorded. */
export function MonitoredSitesSection() {
  const state = useMonitoringRules();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{translate('monitoredSitesTitle')}</CardTitle>
        <CardDescription>{translate('monitoredSitesDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <SectionBody state={state} />
      </CardContent>
    </Card>
  );
}
