import { useEffect, useState } from 'react';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import {
  listMonitoringRules,
  onMonitoringRulesChanged,
} from '@/storage/monitoring-rule-repository';

export type MonitoringRulesState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  | { status: 'ready'; rules: MonitoringRule[] };

/**
 * Live view of the stored rules: loads once and reloads whenever local storage reports a change,
 * so edits made in another tab or by the background worker show up without a refresh.
 *
 * @example const state = useMonitoringRules(); if (state.status === 'ready') state.rules
 */
export function useMonitoringRules(): MonitoringRulesState {
  const [state, setState] = useState<MonitoringRulesState>({ status: 'loading' });
  useEffect(() => {
    let active = true;
    const reload = () =>
      listMonitoringRules().then(
        (rules) => active && setState({ status: 'ready', rules }),
        (error: Error) => active && setState({ status: 'failed', detail: error.message }),
      );
    void reload();
    const stopListening = onMonitoringRulesChanged(reload);
    return () => {
      active = false;
      stopListening();
    };
  }, []);
  return state;
}
