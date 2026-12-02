import { translate } from '@/platform/translate';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/ui/components/ui/card';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { useSettings, type SettingsState } from '@/ui/hooks/use-settings';
import { ExcludedSitesCard } from '@/ui/features/excluded-sites/ExcludedSitesCard';
import { AppearanceSettings } from './AppearanceSettings';
import { IdleThresholdForm } from './IdleThresholdForm';
import { TrackingSettings } from './TrackingSettings';

function SectionBody({ state }: { state: SettingsState }) {
  if (state.status === 'loading') return <p>{translate('settingsLoading')}</p>;
  if (state.status === 'failed') {
    return (
      <FieldError
        id="settings-load-error"
        message={translate('settingsLoadFailed', [state.detail])}
      />
    );
  }
  return (
    <>
      <AppearanceSettings settings={state.settings} />
      <TrackingSettings settings={state.settings} />
      <IdleThresholdForm settings={state.settings} />
    </>
  );
}

/** Options page section for preferences.  */
export function SettingsSection() {
  const state = useSettings();
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{translate('settingsTitle')}</CardTitle>
          <CardDescription>{translate('settingsDescription')}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <SectionBody state={state} />
        </CardContent>
      </Card>
      <ExcludedSitesCard />
    </div>
  );
}
