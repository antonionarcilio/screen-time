import { addLimit } from './limit-repository';
import { addMonitoringRule } from './monitoring-rule-repository';
import {
  listOverridesOfDay,
  listOverridesSince,
  recordLimitOverride,
} from './limit-override-repository';
import { readStoredOverrides, saveOverrides } from './limit-override-store';

async function softLimit() {
  const rule = await addMonitoringRule({
    hostnamePattern: 'facebook.com',
    displayName: 'Facebook',
    enabled: true,
  });
  return addLimit({
    target: { kind: 'rule', id: rule.id },
    allowanceMinutes: 30,
    mode: 'soft',
    extraMinutes: 5,
    enabled: true,
  });
}

describe('limit override history', () => {
  it('keeps the overrides of earlier days for the Reports history while answering only the asked day', async () => {
    const limit = await softLimit();
    await recordLimitOverride({ limitId: limit.id, day: '2026-03-10', kind: 'extra-minutes' });
    await recordLimitOverride({ limitId: limit.id, day: '2026-03-11', kind: 'extra-minutes' });

    expect(await listOverridesOfDay('2026-03-11')).toHaveLength(1);
    expect(await listOverridesSince('2026-03-09', '2026-03-11')).toHaveLength(2);
  });

  it('answers only the overrides from the first day on', async () => {
    const limit = await softLimit();
    await recordLimitOverride({ limitId: limit.id, day: '2026-03-05', kind: 'extra-minutes' });
    await recordLimitOverride({ limitId: limit.id, day: '2026-03-10', kind: 'extra-minutes' });

    const overrides = await listOverridesSince('2026-03-09', '2026-03-11');
    expect(overrides.map((override) => override.day)).toEqual(['2026-03-10']);
  });

  it('drops the overrides older than the history window the next time they are written', async () => {
    const limit = await softLimit();
    await saveOverrides([
      { limitId: limit.id, day: '2026-01-01', kind: 'extra-minutes' },
      { limitId: limit.id, day: '2026-03-01', kind: 'extra-minutes' },
    ]);

    await recordLimitOverride({ limitId: limit.id, day: '2026-03-11', kind: 'extra-minutes' });

    const days = (await readStoredOverrides()).map((override) => override.day);
    expect(days).toEqual(['2026-03-01', '2026-03-11']);
  });
});
