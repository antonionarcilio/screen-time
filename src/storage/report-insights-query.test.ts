import { addInterval } from './interval-repository';
import { addLimit } from './limit-repository';
import { addMonitoringRule } from './monitoring-rule-repository';
import { recordLimitOverride } from './limit-override-repository';
import {
  queryLimitAdherence,
  querySessionSummary,
  queryTodayAgainstYesterday,
} from './report-insights-query';
import { NO_REPORT_FILTERS } from '@/core/reporting/report-filters';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';

const HOUR = 3_600_000;
const MINUTE = 60_000;
const NOW = Date.UTC(2026, 2, 11, 12);
const TODAY_START = Date.UTC(2026, 2, 11);

async function databaseWith(intervals: { hostname: string; startedAt: number; endedAt: number }[]) {
  const database = createMemoryScreenTimeDatabase();
  for (const interval of intervals) await addInterval(database, interval);
  return database;
}

const common = { timeZone: 'UTC', openInterval: null, nowMilliseconds: NOW, categories: [] };

describe('report insights queries', () => {
  it('summarises the sessions of the range, counting the interval in progress', async () => {
    const database = await databaseWith([
      {
        hostname: 'a.com',
        startedAt: TODAY_START + HOUR,
        endedAt: TODAY_START + HOUR + 10 * MINUTE,
      },
    ]);
    const summary = await querySessionSummary({
      ...common,
      database,
      rules: [],
      filters: NO_REPORT_FILTERS,
      openInterval: { hostname: 'a.com', startedAt: NOW - 6 * MINUTE },
      range: { firstDay: '2026-03-11', lastDay: '2026-03-11' },
    });
    expect(summary?.sessionCount).toBe(2);
    expect(summary?.totalMilliseconds).toBe(16 * MINUTE);
  });

  it('compares today with yesterday at the same time of day', async () => {
    const database = await databaseWith([
      { hostname: 'a.com', startedAt: TODAY_START - 20 * HOUR, endedAt: TODAY_START - 18 * HOUR },
      { hostname: 'a.com', startedAt: TODAY_START + 8 * HOUR, endedAt: TODAY_START + 11 * HOUR },
    ]);
    const result = await queryTodayAgainstYesterday({
      ...common,
      database,
      rules: [],
      filters: NO_REPORT_FILTERS,
    });
    expect(result.todayMilliseconds).toBe(3 * HOUR);
    expect(result.comparison).toEqual({ direction: 'up', percent: 50 });
  });

  it('judges the limits over the week ending on the last day, with the extra minutes taken', async () => {
    const rule = await addMonitoringRule({
      hostnamePattern: 'a.com',
      displayName: 'A',
      enabled: true,
    });
    const limit = await addLimit({
      target: { kind: 'rule', id: rule.id },
      allowanceMinutes: 30,
      mode: 'soft',
      extraMinutes: 5,
      enabled: true,
    });
    await recordLimitOverride({ limitId: limit.id, day: '2026-03-10', kind: 'extra-minutes' });
    const database = await databaseWith([
      { hostname: 'a.com', startedAt: TODAY_START - 14 * HOUR, endedAt: TODAY_START - 13 * HOUR },
    ]);
    const adherence = await queryLimitAdherence({
      ...common,
      database,
      rules: [rule],
      limits: [limit],
      lastDay: '2026-03-11',
    });
    expect(adherence.periodDays).toBe(7);
    expect(adherence.rows[0]?.dayStates[5]).toBe('reached-extra');
    expect(adherence.extraMinutes).toBe(5);
  });
});
