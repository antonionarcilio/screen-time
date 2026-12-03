import { translate } from '@/platform/translate';
import {
  DEFAULT_IDLE_THRESHOLD_SECONDS,
  MINIMUM_IDLE_THRESHOLD_SECONDS,
  type Settings,
} from '@/schemas/settings';
import { NumberSettingForm } from './NumberSettingForm';
import { useIdleThresholdForm } from './use-idle-threshold-form';

function idleThresholdHelp(): string {
  const range = [String(MINIMUM_IDLE_THRESHOLD_SECONDS), String(DEFAULT_IDLE_THRESHOLD_SECONDS)];
  return `${translate('settingsIdleThresholdHelp', range)} ${translate('settingsPassiveWatchingLimitation')}`;
}

/** The idle threshold field: validates on save, shows the error next to the input, never half-saves. */
export function IdleThresholdForm({ settings }: { settings: Settings }) {
  const form = useIdleThresholdForm(settings);
  return (
    <NumberSettingForm
      label={translate('settingsIdleThresholdLabel')}
      help={idleThresholdHelp()}
      saveLabel={translate('settingsSaveButton')}
      form={form}
    />
  );
}
