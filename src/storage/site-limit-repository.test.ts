import { addLimit, listLimits } from './limit-repository';
import { addMonitoringRule } from './monitoring-rule-repository';
import { removeSiteLimit, setSiteAllowance } from './site-limit-repository';

const facebook = { hostnamePattern: 'facebook.com', displayName: 'Facebook', enabled: true };

describe('site limit repository', () => {
  it('creates an enabled soft limit with the default extra minutes when the site has none', async () => {
    const rule = await addMonitoringRule(facebook);

    await setSiteAllowance(rule.id, 45);

    expect(await listLimits()).toMatchObject([
      {
        target: { kind: 'rule', id: rule.id },
        allowanceMinutes: 45,
        mode: 'soft',
        extraMinutes: 5,
        enabled: true,
      },
    ]);
  });

  it('updates only the allowance, keeping a hard mode, its extra minutes and the paused flag', async () => {
    const rule = await addMonitoringRule(facebook);
    await addLimit({
      target: { kind: 'rule', id: rule.id },
      allowanceMinutes: 30,
      mode: 'hard',
      extraMinutes: 12,
      enabled: false,
    });

    await setSiteAllowance(rule.id, 90);

    expect(await listLimits()).toMatchObject([
      { allowanceMinutes: 90, mode: 'hard', extraMinutes: 12, enabled: false },
    ]);
  });

  it.each([
    [0, 'got 0, expected a whole number of minutes from 1 to 1440'],
    [1441, 'got 1441, expected a whole number of minutes from 1 to 1440'],
    [1.5, 'got 1.5, expected a whole number of minutes from 1 to 1440'],
  ])(
    'rejects the allowance %j with a readable message and stores nothing',
    async (value, message) => {
      const rule = await addMonitoringRule(facebook);

      await expect(setSiteAllowance(rule.id, value)).rejects.toThrow(message);
      expect(await listLimits()).toEqual([]);
    },
  );

  it('rejects a site that is not monitored', async () => {
    await expect(setSiteAllowance('missing-rule', 30)).rejects.toThrow(
      'Unknown limit target: got monitored site id "missing-rule"',
    );
  });

  it('removes the limit of the site and keeps the limits of other sites', async () => {
    const rule = await addMonitoringRule(facebook);
    const other = await addMonitoringRule({ ...facebook, hostnamePattern: 'x.com' });
    await setSiteAllowance(rule.id, 30);
    await setSiteAllowance(other.id, 40);

    await removeSiteLimit(rule.id);

    expect(await listLimits()).toMatchObject([{ target: { id: other.id }, allowanceMinutes: 40 }]);
  });

  it('removes nothing without error when the site has no limit', async () => {
    const rule = await addMonitoringRule(facebook);

    await expect(removeSiteLimit(rule.id)).resolves.toBeUndefined();
    expect(await listLimits()).toEqual([]);
  });

  it('ends with exactly one limit after two quick calls for the same site', async () => {
    const rule = await addMonitoringRule(facebook);

    await Promise.all([setSiteAllowance(rule.id, 20), setSiteAllowance(rule.id, 50)]);

    expect(await listLimits()).toMatchObject([{ allowanceMinutes: 50 }]);
  });
});
