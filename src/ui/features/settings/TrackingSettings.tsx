import { useId } from 'react';
import { translate } from '@/platform/translate';
import type { Settings } from '@/schemas/settings';
import { Label } from '@/ui/components/ui/label';
import { Switch } from '@/ui/components/ui/switch';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import type { Choice } from './ChoiceSettingField';
import { SavedChoiceField } from './SavedChoiceField';
import { useSettingSaver } from './use-setting-saver';

// "all" is listed but disabled: the setting is reserved for a future version (see schemas/settings).
function monitoringModeChoices(): Choice[] {
  return [
    { value: 'allowlist', label: translate('settingsMonitoringModeOptionAllowlist') },
    { value: 'all', label: translate('settingsMonitoringModeOptionAll'), disabled: true },
  ];
}

function IncognitoSwitch({ settings }: { settings: Settings }) {
  const switchId = useId();
  const { save, errorMessage } = useSettingSaver();
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-3">
        <Switch
          id={switchId}
          checked={settings.trackIncognito}
          onCheckedChange={(enabled) => void save({ trackIncognito: enabled })}
        />
        <Label htmlFor={switchId}>{translate('settingsIncognitoLabel')}</Label>
      </div>
      <p className="text-muted-foreground text-sm">{translate('settingsIncognitoHelp')}</p>
      <FieldError id={`${switchId}-error`} message={errorMessage} />
    </div>
  );
}

/** What gets tracked: the incognito toggle and the monitoring mode (allowlist is the only one). */
export function TrackingSettings({ settings }: { settings: Settings }) {
  return (
    <>
      <IncognitoSwitch settings={settings} />
      <SavedChoiceField
        settingName="monitoringMode"
        label={translate('settingsMonitoringModeLabel')}
        help={translate('settingsMonitoringModeHelp')}
        value={settings.monitoringMode}
        choices={monitoringModeChoices()}
      />
    </>
  );
}
