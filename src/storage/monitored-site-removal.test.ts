import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { addLimit, listLimits } from './limit-repository';
import { removeMonitoredSite } from './monitored-site-removal';
import { addMonitoringRule, listMonitoringRules } from './monitoring-rule-repository';

const draft = (hostnamePattern: string) => ({
  hostnamePattern,
  displayName: hostnamePattern,
  enabled: true,
});

async function seed() {
  const database = createMemoryScreenTimeDatabase();
  const facebook = await addMonitoringRule(draft('facebook.com'));
  await addMonitoringRule(draft('m.facebook.com'));
  await addMonitoringRule(draft('github.com'));
  await database.intervals.bulkAdd(
    ['facebook.com', 'www.facebook.com', 'm.facebook.com', 'github.com'].map(
      (hostname, index) =>
        ({ hostname, startedAt: index * 10_000, endedAt: index * 10_000 + 5_000 }) as never,
    ),
  );
  return { database, facebook };
}

const remainingHostnames = async (database: ReturnType<typeof createMemoryScreenTimeDatabase>) =>
  (await database.intervals.toArray()).map(({ hostname }) => hostname).sort();

describe('removeMonitoredSite', () => {
  it('keeps the recorded intervals when the history is kept', async () => {
    const { database, facebook } = await seed();

    await removeMonitoredSite(database, facebook.id, { keepHistory: true });

    expect(await database.intervals.count()).toBe(4);
    expect(await listMonitoringRules()).toHaveLength(2);
  });

  it('also deletes the intervals of the hostname and its subdomains when the history is not kept', async () => {
    const { database, facebook } = await seed();

    await removeMonitoredSite(database, facebook.id, { keepHistory: false });

    // m.facebook.com has its own, more specific rule, so its history stays with that rule.
    expect(await remainingHostnames(database)).toEqual(['github.com', 'm.facebook.com']);
    expect((await listMonitoringRules()).map((rule) => rule.hostnamePattern)).toEqual([
      'm.facebook.com',
      'github.com',
    ]);
  });

  it('removes the limits of the site in both cases', async () => {
    const { database, facebook } = await seed();
    await addLimit({
      target: { kind: 'rule', id: facebook.id },
      allowanceMinutes: 10,
      mode: 'soft',
      enabled: true,
    });

    await removeMonitoredSite(database, facebook.id, { keepHistory: true });

    expect(await listLimits()).toEqual([]);
  });

  it('deletes nothing when the rule is unknown', async () => {
    const { database } = await seed();

    await expect(removeMonitoredSite(database, 'missing', { keepHistory: false })).rejects.toThrow(
      'Unknown monitoring rule',
    );

    expect(await database.intervals.count()).toBe(4);
  });
});
