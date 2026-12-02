import { useId } from 'react';
import { translate } from '@/platform/translate';
import type { Settings } from '@/schemas/settings';
import type { ScreenTimeDatabase } from '@/storage/database';
import { Label } from '@/ui/components/ui/label';
import { Switch } from '@/ui/components/ui/switch';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { DeleteObservedData } from './DeleteObservedData';
import { MonitorEverythingSetting } from './MonitorEverythingSetting';
import { ObservedRetentionForm } from './ObservedRetentionForm';
import { useSettingSaver } from './use-setting-saver';

interface SettingSwitchProps {
  settingName: 'trackIncognito' | 'countFullscreenAsActivity';
  checked: boolean;
  label: string;
  help: string;
}

function SettingSwitch({ settingName, checked, label, help }: SettingSwitchProps) {
  const switchId = useId();
  const { save, errorMessage } = useSettingSaver();
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-3">
        <Switch
          id={switchId}
          checked={checked}
          onCheckedChange={(enabled) => void save({ [settingName]: enabled })}
        />
        <Label htmlFor={switchId}>{label}</Label>
      </div>
      <p className="text-muted-foreground text-sm">{help}</p>
      <FieldError id={`${switchId}-error`} message={errorMessage} />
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

function FullscreenActivitySwitch({ settings }: { settings: Settings }) {
  return (
    <SettingSwitch
      settingName="countFullscreenAsActivity"
      checked={settings.countFullscreenAsActivity}
      label={translate('settingsFullscreenActivityLabel')}
      help={translate('settingsFullscreenActivityHelp')}
    />
  );
}

/** What gets tracked: the incognito and full-screen toggles and the monitor-everything mode. */
export function TrackingSettings(props: { settings: Settings; database: ScreenTimeDatabase }) {
  const { settings, database } = props;
  return (
    <>
      <IncognitoSwitch settings={settings} />
      <FullscreenActivitySwitch settings={settings} />
      <MonitorEverythingSetting settings={settings} database={database} />
      <ObservedRetentionForm settings={settings} />
      <DeleteObservedData database={database} />
    </>
  );
}
