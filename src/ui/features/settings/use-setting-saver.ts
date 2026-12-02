import { useState } from 'react';
import { translate } from '@/platform/translate';
import { updateSettings } from '@/storage/settings-repository';

/**
 * Saves one setting the moment the user changes it (selects and switches have no Save button) and
 * keeps the error, if any, to show next to the control.
 *
 * @example const { save, errorMessage } = useSettingSaver(); save({ theme: 'dark' })
 */
export function useSettingSaver() {
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  // A change is either the settings to update or a custom action that saves them (the off flow).
  async function save(change: Record<string, unknown> | (() => Promise<unknown>)) {
    try {
      await (typeof change === 'function' ? change() : updateSettings(change));
      setErrorMessage(undefined);
    } catch (error) {
      setErrorMessage(translate('settingsSaveFailed', [(error as Error).message]));
    }
  }
  return { save, errorMessage };
}
