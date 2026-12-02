import { useState, type FormEvent } from 'react';
import { translate } from '@/platform/translate';
import type { Settings } from '@/schemas/settings';
import { updateSettings } from '@/storage/settings-repository';
import { checkObservedRetentionInput } from './check-observed-retention-input';
import type { SaveOutcome } from './use-idle-threshold-form';

async function saveObservedRetention(typed: string): Promise<SaveOutcome> {
  const check = checkObservedRetentionInput(typed);
  if (!check.success) return { kind: 'error', message: check.message };
  try {
    await updateSettings({ observedRetentionDays: check.days });
    return { kind: 'saved' };
  } catch (error) {
    return { kind: 'error', message: translate('settingsSaveFailed', [(error as Error).message]) };
  }
}

/** State and save flow of the retention field: validate, show the error, or save. */
export function useObservedRetentionForm(settings: Settings) {
  const [typed, setTyped] = useState(String(settings.observedRetentionDays));
  const [outcome, setOutcome] = useState<SaveOutcome>({ kind: 'none' });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setOutcome(await saveObservedRetention(typed));
  }

  const errorMessage = outcome.kind === 'error' ? outcome.message : undefined;
  return { typed, setTyped, outcome, errorMessage, submit };
}
