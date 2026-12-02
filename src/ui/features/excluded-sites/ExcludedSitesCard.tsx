import { translate } from '@/platform/translate';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { removeExcludedHostname } from '@/storage/exclusion-list-repository';
import { Button } from '@/ui/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/ui/components/ui/card';
import { FieldError, RuleTextField } from '@/ui/features/monitored-sites/RuleTextField';
import { useExcludedHostnames } from '@/ui/hooks/use-excluded-hostnames';
import { useMonitoringRules } from '@/ui/hooks/use-monitoring-rules';
import { useExcludedSiteForm } from './use-excluded-site-form';

function AddExcludedSiteForm(props: { hostnames: string[]; rules: readonly MonitoringRule[] }) {
  const form = useExcludedSiteForm(props.hostnames, props.rules);
  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-3">
      <RuleTextField
        label={translate('excludedSitesHostnameLabel')}
        placeholder={translate('excludedSitesHostnamePlaceholder')}
        value={form.hostname}
        errorMessage={form.errorMessage}
        onChange={form.setHostname}
      />
      <div>
        <Button type="submit">{translate('excludedSitesAddButton')}</Button>
      </div>
    </form>
  );
}

function ExcludedSiteRow({ hostname }: { hostname: string }) {
  return (
    <li className="flex items-center gap-3 py-3">
      <p className="flex-1 font-medium">{hostname}</p>
      <Button
        variant="outline"
        size="sm"
        aria-label={translate('excludedSitesRemoveAction', [hostname])}
        onClick={() => void removeExcludedHostname(hostname)}
      >
        {translate('excludedSitesRemoveButton')}
      </Button>
    </li>
  );
}

function ExcludedSiteList({ hostnames }: { hostnames: string[] }) {
  if (hostnames.length === 0) {
    return <p className="text-muted-foreground text-sm">{translate('excludedSitesEmpty')}</p>;
  }
  return (
    <ul className="divide-y">
      {hostnames.map((hostname) => (
        <ExcludedSiteRow key={hostname} hostname={hostname} />
      ))}
    </ul>
  );
}

function CardBody() {
  const state = useExcludedHostnames();
  const rulesState = useMonitoringRules();
  if (state.status === 'loading') return <p>{translate('excludedSitesLoading')}</p>;
  if (state.status === 'failed') {
    const message = translate('excludedSitesLoadFailed', [state.detail]);
    return <FieldError id="excluded-sites-load-error" message={message} />;
  }
  const rules = rulesState.status === 'ready' ? rulesState.rules : [];
  return (
    <>
      <AddExcludedSiteForm hostnames={state.hostnames} rules={rules} />
      <ExcludedSiteList hostnames={state.hostnames} />
    </>
  );
}

/**
 * Settings card for the sites that are never recorded. Each entry covers its subdomains; adding
 * one that a monitored site already uses is refused with an explanation.
 */
export function ExcludedSitesCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{translate('excludedSitesTitle')}</CardTitle>
        <CardDescription>{translate('excludedSitesDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <CardBody />
      </CardContent>
    </Card>
  );
}
