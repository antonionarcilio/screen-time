import { useState, type FormEvent } from 'react';
import { translate } from '@/platform/translate';
import type { Settings } from '@/schemas/settings';
import { updateSettings } from '@/storage/settings-repository';
import { checkIdleThresholdInput } from './check-idle-threshold-input';

export type SaveOutcome = { kind: 'none' } | { kind: 'saved' } | { kind: 'error'; message: string };

async function saveIdleThreshold(typed: string): Promise<SaveOutcome> {
  const check = checkIdleThresholdInput(typed);
  if (!check.success) return { kind: 'error', message: check.message };
  try {
    await updateSettings({ idleThresholdSeconds: check.seconds });
    return { kind: 'saved' };
  } catch (error) {
    return { kind: 'error', message: translate('settingsSaveFailed', [(error as Error).message]) };
  }
}

/** State and save flow of the idle threshold field: validate, show the error, or save. */
export function useIdleThresholdForm(settings: Settings) {
  const [typed, setTyped] = useState(String(settings.idleThresholdSeconds));
  const [outcome, setOutcome] = useState<SaveOutcome>({ kind: 'none' });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setOutcome(await saveIdleThreshold(typed));
  }

  const errorMessage = outcome.kind === 'error' ? outcome.message : undefined;
  return { typed, setTyped, outcome, errorMessage, submit };
}
