import { translate } from '@/platform/translate';
import type { Settings } from '@/schemas/settings';
import type { ScreenTimeDatabase } from '@/storage/database';
import { SettingRow } from '@/ui/components/SettingRow';
import { Switch } from '@/ui/components/ui/switch';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { DeleteObservedData } from './DeleteObservedData';
import { MonitorEverythingSetting } from './MonitorEverythingSetting';
import { ObservedRetentionForm } from './ObservedRetentionForm';
import type { Choice } from './ChoiceSettingField';
import { SavedChoiceField } from './SavedChoiceField';
import { useSettingSaver } from './use-setting-saver';

interface SettingSwitchProps {
  settingName: 'trackIncognito';
  checked: boolean;
  label: string;
  help: string;
}

function SettingSwitch({ settingName, checked, label, help }: SettingSwitchProps) {
  const { save, errorMessage } = useSettingSaver();
  return (
    <div>
      <SettingRow title={label} description={help}>
        <Switch
          aria-label={label}
          checked={checked}
          onCheckedChange={(enabled) => void save({ [settingName]: enabled })}
        />
      </SettingRow>
      <FieldError id={`${settingName}-error`} message={errorMessage} />
    </div>
  );
}

function IncognitoSwitch({ settings }: { settings: Settings }) {
  return (
    <SettingSwitch
      settingName="trackIncognito"
      checked={settings.trackIncognito}
      label={translate('settingsIncognitoLabel')}
      help={translate('settingsIncognitoHelp')}
    />
  );
}

function fullscreenChoices(): Choice[] {
  return [
    { value: 'normal', label: translate('settingsFullscreenOptionNormal') },
    { value: 'counts-when-idle', label: translate('settingsFullscreenOptionCountsWhenIdle') },
    { value: 'never-counts', label: translate('settingsFullscreenOptionNever') },
  ];
}

function FullscreenBehaviorField({ settings }: { settings: Settings }) {
  return (
    <SavedChoiceField
      settingName="fullscreenBehavior"
      label={translate('settingsFullscreenLabel')}
      help={translate('settingsFullscreenHelp')}
      value={settings.fullscreenBehavior}
      choices={fullscreenChoices()}
    />
  );
}

/** What gets tracked: the incognito toggle, the full-screen behavior and the monitor-everything mode. */
export function TrackingSettings(props: { settings: Settings; database: ScreenTimeDatabase }) {
  const { settings, database } = props;
  return (
    <>
      <IncognitoSwitch settings={settings} />
      <FullscreenBehaviorField settings={settings} />
      <MonitorEverythingSetting settings={settings} database={database} />
      <ObservedRetentionForm settings={settings} />
      <DeleteObservedData database={database} />
    </>
  );
}
