import { renderHook, waitFor } from '@testing-library/react';
import { addInterval } from '@/storage/interval-repository';
import { addCategory } from '@/storage/category-repository';
import { addLimit } from '@/storage/limit-repository';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { addMonitoringRule, updateMonitoringRule } from '@/storage/monitoring-rule-repository';
import { saveTrackingState } from '@/storage/tracking-state-repository';
import { createFakeClock } from '@/testing/fake-clock';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { useLimitUsages } from './use-limit-usages';

const SAO_PAULO = 'America/Sao_Paulo';
const TOKYO = 'Asia/Tokyo';
const minutes = (count: number) => count * 60_000;
// São Paulo is UTC-3 all year since 2019: local 09:00 on 2026-01-15 is 12:00 UTC.
const saoPauloAt = (hour: number, minute = 0) => Date.UTC(2026, 0, 15, hour + 3, minute);

async function addSite(hostnamePattern: string, categoryId?: string) {
  return addMonitoringRule({
    hostnamePattern,
    displayName: hostnamePattern,
    enabled: true,
    categoryId,
  });
}

const softLimit = { allowanceMinutes: 60, mode: 'soft', extraMinutes: 5, enabled: true } as const;

function setup(nowAt: number, timeZone = SAO_PAULO) {
  const database = createMemoryScreenTimeDatabase();
  const clock = createFakeClock(nowAt);
  const view = renderHook(() => useLimitUsages(database, clock.now, timeZone));
  return { database, clock, view };
}

// Polls until the live view reports the expected usage: the view reloads from storage on its own.
async function expectUsage(
  view: ReturnType<typeof setup>['view'],
  limitId: string,
  expected: number,
) {
  await waitFor(() => {
    const state = view.result.current;
    expect(state.status === 'ready' && state.usageByLimitId.get(limitId)).toBe(expected);
  });
}

async function siteLimit(rule: Pick<MonitoringRule, 'id'>) {
  return addLimit({ target: { kind: 'rule', id: rule.id }, ...softLimit });
}

describe('useLimitUsages: site limit', () => {
  it('sums every interval of the rule hostnames, subdomains included, and ignores other sites', async () => {
    const { database, view } = setup(saoPauloAt(18));
    const rule = await addSite('facebook.com');
    const limit = await siteLimit(rule);
    await addInterval(database, {
      hostname: 'facebook.com',
      startedAt: saoPauloAt(9),
      endedAt: saoPauloAt(9, 10),
    });
    await addInterval(database, {
      hostname: 'm.facebook.com',
      startedAt: saoPauloAt(11),
      endedAt: saoPauloAt(11, 20),
    });
    await addInterval(database, {
      hostname: 'notfacebook.com',
      startedAt: saoPauloAt(12),
      endedAt: saoPauloAt(13),
    });
    await addInterval(database, {
      hostname: 'youtube.com',
      startedAt: saoPauloAt(14),
      endedAt: saoPauloAt(15),
    });

    await expectUsage(view, limit.id, minutes(30));
  });

  it('counts the interval in progress up to now', async () => {
    const { view } = setup(saoPauloAt(10, 15));
    const rule = await addSite('facebook.com');
    const limit = await siteLimit(rule);
    await saveTrackingState({
      focusedTab: null,
      openInterval: { hostname: 'm.facebook.com', startedAt: saoPauloAt(10) },
      idle: false,
      locked: false,
      windowFullscreen: false,
      openObservedSession: null,
    });

    await expectUsage(view, limit.id, minutes(15));
  });

  it('keeps only the part of an interval that is inside the local day', async () => {
    const { database, view } = setup(saoPauloAt(8));
    const rule = await addSite('facebook.com');
    const limit = await siteLimit(rule);
    // Yesterday 23:40 to today 00:20 local: only the 20 minutes after midnight count.
    await addInterval(database, {
      hostname: 'facebook.com',
      startedAt: saoPauloAt(0) - minutes(20),
      endedAt: saoPauloAt(0, 20),
    });

    await expectUsage(view, limit.id, minutes(20));
  });

  it('draws the day by the given time zone, not by UTC', async () => {
    // Tokyo (UTC+9) opens the 15th at 15:00 UTC on the 14th: the interval 14:00-15:30 UTC crosses
    // that midnight, while in São Paulo (UTC-3) it sits wholly inside the 14th.
    const now = Date.UTC(2026, 0, 14, 16, 30);
    const tokyo = setup(now, TOKYO);
    const rule = await addSite('facebook.com');
    const limit = await siteLimit(rule);
    await addInterval(tokyo.database, {
      hostname: 'facebook.com',
      startedAt: Date.UTC(2026, 0, 14, 14),
      endedAt: Date.UTC(2026, 0, 14, 15, 30),
    });
    await expectUsage(tokyo.view, limit.id, minutes(30));

    const saoPaulo = renderHook(() => useLimitUsages(tokyo.database, () => now, SAO_PAULO));
    await expectUsage(saoPaulo, limit.id, minutes(90));
  });
});

describe('useLimitUsages: category limit', () => {
  it('sums the time of every site in the category and follows a site that moves out', async () => {
    const { database, view } = setup(saoPauloAt(18));
    const social = await addCategory({ name: 'Social', color: '#4f46e5' });
    const facebook = await addSite('facebook.com', social.id);
    await addSite('reddit.com', social.id);
    await addSite('github.com');
    const limit = await addLimit({ target: { kind: 'category', id: social.id }, ...softLimit });
    await addInterval(database, {
      hostname: 'facebook.com',
      startedAt: saoPauloAt(9),
      endedAt: saoPauloAt(9, 10),
    });
    await addInterval(database, {
      hostname: 'old.reddit.com',
      startedAt: saoPauloAt(10),
      endedAt: saoPauloAt(10, 5),
    });
    await addInterval(database, {
      hostname: 'github.com',
      startedAt: saoPauloAt(11),
      endedAt: saoPauloAt(12),
    });
    await expectUsage(view, limit.id, minutes(15));

    await updateMonitoringRule(facebook.id, { ...facebook, categoryId: undefined });

    await expectUsage(view, limit.id, minutes(5));
  });
});
