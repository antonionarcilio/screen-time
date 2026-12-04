import { fakeBrowser } from 'wxt/testing/fake-browser';
import { addCategory, listCategories, removeCategory } from './category-repository';
import {
  addLimit,
  listLimits,
  removeLimit,
  setLimitEnabled,
  updateLimit,
} from './limit-repository';
import {
  addMonitoringRule,
  removeMonitoringRule,
  updateMonitoringRule,
} from './monitoring-rule-repository';

const facebook = { hostnamePattern: 'facebook.com', displayName: 'Facebook', enabled: true };
const settings = { allowanceMinutes: 60, mode: 'soft', enabled: true } as const;

async function addSiteLimit(overrides: Record<string, unknown> = {}) {
  const rule = await addMonitoringRule(facebook);
  const limit = await addLimit({
    target: { kind: 'rule', id: rule.id },
    ...settings,
    ...overrides,
  });
  return { rule, limit };
}

describe('limit repository', () => {
  it('stores a limit for a site with the default of 5 extra minutes', async () => {
    const { rule, limit } = await addSiteLimit();

    expect(limit).toMatchObject({ target: { kind: 'rule', id: rule.id }, extraMinutes: 5 });
    expect(await listLimits()).toEqual([limit]);
  });

  it('stores a limit for a category', async () => {
    const category = await addCategory({ name: 'Social', color: '#4f46e5' });

    const limit = await addLimit({ target: { kind: 'category', id: category.id }, ...settings });

    expect((await listLimits())[0]).toEqual(limit);
  });

  it.each([
    [0, 'Invalid daily allowance: got 0, expected a whole number of minutes from 1 to 1440'],
    [1441, 'Invalid daily allowance: got 1441, expected a whole number of minutes from 1 to 1440'],
    [1.5, 'Invalid daily allowance: got 1.5, expected a whole number of minutes from 1 to 1440'],
    ['60', 'Invalid daily allowance: got "60", expected a whole number of minutes from 1 to 1440'],
  ])(
    'rejects the allowance %j naming the value and the shape',
    async (allowanceMinutes, message) => {
      await expect(addSiteLimit({ allowanceMinutes })).rejects.toThrow(message);
      expect(await listLimits()).toEqual([]);
    },
  );

  it.each([0, 121, 2.5])('rejects %j extra minutes naming the value', async (extraMinutes) => {
    await expect(addSiteLimit({ extraMinutes })).rejects.toThrow(
      `Invalid extra minutes: got ${extraMinutes}, expected a whole number of minutes from 1 to 120`,
    );
  });

  it('keeps the warning minutes when given and leaves them out otherwise', async () => {
    const { limit: warned } = await addSiteLimit({ warningMinutes: 10 });
    expect(warned.warningMinutes).toBe(10);
    const category = await addCategory({ name: 'Social', color: '#4f46e5' });
    const plain = await addLimit({ target: { kind: 'category', id: category.id }, ...settings });
    expect('warningMinutes' in plain).toBe(false);
  });

  it.each([0, 1441, 2.5])('rejects %j warning minutes naming the value', async (warningMinutes) => {
    await expect(addSiteLimit({ warningMinutes })).rejects.toThrow(
      `Invalid warning minutes: got ${warningMinutes}, expected a whole number of minutes from 1 to 1440`,
    );
  });

  it('rejects an unknown mode naming the value', async () => {
    await expect(addSiteLimit({ mode: 'medium' })).rejects.toThrow(
      'Invalid limit mode: got "medium", expected "soft" or "hard"',
    );
  });

  it('rejects a target that is not a monitored site or a category', async () => {
    await expect(addLimit({ target: { kind: 'rule', id: 'ghost' }, ...settings })).rejects.toThrow(
      'Unknown limit target: got monitored site id "ghost", expected the id of an existing monitored site',
    );
    await expect(
      addLimit({ target: { kind: 'category', id: 'ghost' }, ...settings }),
    ).rejects.toThrow('got category id "ghost", expected the id of an existing category');
  });

  it('rejects a second limit for the same target', async () => {
    const { rule } = await addSiteLimit();

    await expect(addLimit({ target: { kind: 'rule', id: rule.id }, ...settings })).rejects.toThrow(
      `Duplicate limit target: got "rule:${rule.id}", expected a site or category that has no other limit`,
    );
    expect(await listLimits()).toHaveLength(1);
  });

  it('edits, pauses and removes a limit', async () => {
    const { rule, limit } = await addSiteLimit();

    await updateLimit(limit.id, { ...limit, allowanceMinutes: 90, mode: 'hard' });
    await setLimitEnabled(limit.id, false);
    expect(await listLimits()).toMatchObject([
      { id: limit.id, target: { id: rule.id }, allowanceMinutes: 90, mode: 'hard', enabled: false },
    ]);

    await removeLimit(limit.id);
    expect(await listLimits()).toEqual([]);
  });

  it('refuses to read limits that were corrupted in storage', async () => {
    await fakeBrowser.storage.local.set({ limits: [{ id: 'x', allowanceMinutes: 'lots' }] });

    await expect(listLimits()).rejects.toThrow('Invalid stored limits');
  });

  it('keeps the limit when its site is renamed or its pattern is edited', async () => {
    const { rule, limit } = await addSiteLimit();

    await updateMonitoringRule(rule.id, {
      ...facebook,
      hostnamePattern: 'fb.com',
      displayName: 'FB',
    });

    expect(await listLimits()).toEqual([limit]);
  });
});

describe('deleting a target removes its limits', () => {
  it('removes the limit of a deleted site and keeps the others', async () => {
    const { rule } = await addSiteLimit();
    const github = await addMonitoringRule({ ...facebook, hostnamePattern: 'github.com' });
    const kept = await addLimit({ target: { kind: 'rule', id: github.id }, ...settings });

    await removeMonitoringRule(rule.id);

    expect(await listLimits()).toEqual([kept]);
  });

  it('removes the limit of a deleted category and keeps its sites and other limits', async () => {
    const category = await addCategory({ name: 'Social', color: '#4f46e5' });
    const rule = await addMonitoringRule({ ...facebook, categoryId: category.id });
    await addLimit({ target: { kind: 'category', id: category.id }, ...settings });
    const kept = await addLimit({ target: { kind: 'rule', id: rule.id }, ...settings });

    await removeCategory(category.id);

    expect(await listLimits()).toEqual([kept]);
    expect(await listCategories()).toEqual([]);
  });

  it('does not touch limits when the delete fails because the target is unknown', async () => {
    const { limit } = await addSiteLimit();

    await expect(removeMonitoringRule('ghost')).rejects.toThrow('Unknown monitoring rule');

    expect(await listLimits()).toEqual([limit]);
  });
});
