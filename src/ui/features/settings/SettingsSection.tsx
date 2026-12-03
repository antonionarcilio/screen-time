import { useMemo, type ReactNode } from 'react';
import { translate } from '@/platform/translate';
import type { Settings } from '@/schemas/settings';
import { openScreenTimeDatabase, type ScreenTimeDatabase } from '@/storage/database';
import { SectionCard } from '@/ui/components/SectionCard';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { useSettings, type SettingsState } from '@/ui/hooks/use-settings';
import { ExcludedSitesCard } from '@/ui/features/excluded-sites/ExcludedSitesCard';
import { AppearanceSettings } from './AppearanceSettings';
import { IdleThresholdForm } from './IdleThresholdForm';
import { TrackingSettings } from './TrackingSettings';

// The last row of a card has no divider: the card border closes it.
function SettingsGroup(props: { title: string; children: ReactNode }) {
  return (
    <SectionCard title={props.title}>
      <div className="[&>:last-child_[data-slot=setting-row]]:border-b-0">{props.children}</div>
    </SectionCard>
  );
}

function SettingsGroups(props: { settings: Settings; database: ScreenTimeDatabase }) {
  const { settings, database } = props;
  return (
    <>
      <SettingsGroup title={translate('settingsCardGeneralTitle')}>
        <AppearanceSettings settings={settings} />
      </SettingsGroup>
      <SettingsGroup title={translate('settingsCardTrackingTitle')}>
        <TrackingSettings settings={settings} database={database} />
      </SettingsGroup>
      <SettingsGroup title={translate('settingsCardAdvancedTitle')}>
        <IdleThresholdForm settings={settings} />
      </SettingsGroup>
    </>
  );
}

function SectionBody(props: { state: SettingsState; database: ScreenTimeDatabase }) {
  const { state, database } = props;
  if (state.status === 'loading') return <p>{translate('settingsLoading')}</p>;
  if (state.status === 'failed') {
    return (
      <FieldError
        id="settings-load-error"
        message={translate('settingsLoadFailed', [state.detail])}
      />
    );
  }
  return <SettingsGroups settings={state.settings} database={database} />;
}

/** Options page section for preferences.  */
export function SettingsSection({ database }: { database?: ScreenTimeDatabase }) {
  const state = useSettings();
  const activeDatabase = useMemo(() => database ?? openScreenTimeDatabase(), [database]);
  return (
    <div className="flex flex-col gap-5">
      <SectionBody state={state} database={activeDatabase} />
      <ExcludedSitesCard />
    </div>
  );
}
