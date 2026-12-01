import { useEffect, useState } from 'react';
import type { Settings } from '@/schemas/settings';
import { loadSettings, onSettingsChanged } from '@/storage/settings-repository';

export type SettingsState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  | { status: 'ready'; settings: Settings };

/**
 * Live view of the stored settings: loads once and reloads whenever local storage reports a
 * change, so a save made in another tab shows up without a refresh.
 *
 * @example const state = useSettings(); if (state.status === 'ready') state.settings.idleThresholdSeconds
 */
export function useSettings(): SettingsState {
  const [state, setState] = useState<SettingsState>({ status: 'loading' });
  useEffect(() => {
    let active = true;
    const reload = () =>
      loadSettings().then(
        (settings) => active && setState({ status: 'ready', settings }),
        (error: Error) => active && setState({ status: 'failed', detail: error.message }),
      );
    void reload();
    const stopListening = onSettingsChanged(reload);
    return () => {
      active = false;
      stopListening();
    };
  }, []);
  return state;
}
