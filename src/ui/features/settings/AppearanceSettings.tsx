import { translate } from '@/platform/translate';
import type { Settings } from '@/schemas/settings';
import type { Choice } from './ChoiceSettingField';
import { SavedChoiceField } from './SavedChoiceField';

function languageChoices(): Choice[] {
  return [
    { value: 'browser', label: translate('settingsLanguageOptionBrowser') },
    { value: 'pt_BR', label: translate('settingsLanguageOptionPortuguese') },
    { value: 'en', label: translate('settingsLanguageOptionEnglish') },
  ];
}

function themeChoices(): Choice[] {
  return [
    { value: 'system', label: translate('settingsThemeOptionSystem') },
    { value: 'light', label: translate('settingsThemeOptionLight') },
    { value: 'dark', label: translate('settingsThemeOptionDark') },
  ];
}

/** Language and theme: both apply to the open pages as soon as they are saved. */
export function AppearanceSettings({ settings }: { settings: Settings }) {
  return (
    <>
      <SavedChoiceField
        settingName="language"
        label={translate('settingsLanguageLabel')}
        help={translate('settingsLanguageHelp')}
        value={settings.language}
        choices={languageChoices()}
      />
      <SavedChoiceField
        settingName="theme"
        label={translate('settingsThemeLabel')}
        value={settings.theme}
        choices={themeChoices()}
      />
    </>
  );
}
