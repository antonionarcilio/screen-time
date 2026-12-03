import { translate } from '@/platform/translate';
import { DEFAULT_OBSERVED_RETENTION_DAYS, type Settings } from '@/schemas/settings';
import { NumberSettingForm } from './NumberSettingForm';
import { useObservedRetentionForm } from './use-observed-retention-form';

/** The retention field of observed data: validates on save and never half-saves. */
export function ObservedRetentionForm({ settings }: { settings: Settings }) {
  const form = useObservedRetentionForm(settings);
  return (
    <NumberSettingForm
      label={translate('settingsObservedRetentionLabel')}
      help={translate('settingsObservedRetentionHelp', [String(DEFAULT_OBSERVED_RETENTION_DAYS)])}
      saveLabel={translate('settingsObservedRetentionSaveButton')}
      saveVariant="outline"
      form={form}
    />
  );
}
