import { fakeBrowser } from 'wxt/testing/fake-browser';
import {
  addMonitoringRule,
  listMonitoringRules,
  onMonitoringRulesChanged,
  removeMonitoringRule,
  setMonitoringRuleEnabled,
  updateMonitoringRule,
} from './monitoring-rule-repository';

const facebookDraft = { hostnamePattern: 'Facebook.com', displayName: 'Facebook', enabled: true };

describe('monitoring rule repository', () => {
  it('starts empty and persists an added rule in extension local storage', async () => {
    expect(await listMonitoringRules()).toEqual([]);

    const added = await addMonitoringRule(facebookDraft);

    expect(added).toMatchObject({
      hostnamePattern: 'facebook.com',
      displayName: 'Facebook',
      enabled: true,
    });
    expect(await listMonitoringRules()).toEqual([added]);
    expect((await fakeBrowser.storage.local.get('monitoringRules')).monitoringRules).toEqual([
      added,
    ]);
  });

  it('rejects an invalid rule without storing anything', async () => {
    await expect(
      addMonitoringRule({ ...facebookDraft, hostnamePattern: 'localhost/x' }),
    ).rejects.toThrow('got "localhost/x"');
    expect(await listMonitoringRules()).toEqual([]);
  });

  it('rejects a duplicate rule naming the value and keeps the stored list', async () => {
    const added = await addMonitoringRule(facebookDraft);
    await expect(
      addMonitoringRule({ ...facebookDraft, hostnamePattern: 'www.facebook.com' }),
    ).rejects.toThrow('Duplicate monitoring rule: got "facebook.com"');
    expect(await listMonitoringRules()).toEqual([added]);
  });

  it('edits a rule keeping its id and refuses to make it a duplicate', async () => {
    const facebook = await addMonitoringRule(facebookDraft);
    await addMonitoringRule({
      hostnamePattern: 'youtube.com',
      displayName: 'YouTube',
      enabled: true,
    });

    const edited = await updateMonitoringRule(facebook.id, { ...facebookDraft, displayName: 'FB' });
    expect(edited).toMatchObject({ id: facebook.id, displayName: 'FB' });
    await expect(
      updateMonitoringRule(facebook.id, { ...facebookDraft, hostnamePattern: 'youtube.com' }),
    ).rejects.toThrow('got "youtube.com"');
  });

  it('pauses, resumes and removes a rule', async () => {
    const { id } = await addMonitoringRule(facebookDraft);

    await setMonitoringRuleEnabled(id, false);
    expect((await listMonitoringRules())[0]).toMatchObject({ enabled: false });
    await setMonitoringRuleEnabled(id, true);
    expect((await listMonitoringRules())[0]).toMatchObject({ enabled: true });

    await removeMonitoringRule(id);
    expect(await listMonitoringRules()).toEqual([]);
  });

  it('names the unknown id when editing or removing a rule that does not exist', async () => {
    await expect(removeMonitoringRule('ghost')).rejects.toThrow('got id "ghost"');
    await expect(setMonitoringRuleEnabled('ghost', true)).rejects.toThrow('got id "ghost"');
  });

  it('validates stored data on read instead of trusting it', async () => {
    await fakeBrowser.storage.local.set({
      monitoringRules: [{ id: 'x', hostnamePattern: 'bad host' }],
    });
    await expect(listMonitoringRules()).rejects.toThrow('got "bad host"');
  });

  it('keeps every rule when additions happen at the same time', async () => {
    await Promise.all([
      addMonitoringRule(facebookDraft),
      addMonitoringRule({ hostnamePattern: 'youtube.com', displayName: 'YouTube', enabled: true }),
    ]);
    expect(await listMonitoringRules()).toHaveLength(2);
  });

  it('notifies subscribers when rules change and stops after unsubscribing', async () => {
    const listener = vi.fn();
    const stop = onMonitoringRulesChanged(listener);
    await addMonitoringRule(facebookDraft);
    expect(listener).toHaveBeenCalledTimes(1);

    stop();
    await addMonitoringRule({
      hostnamePattern: 'youtube.com',
      displayName: 'YouTube',
      enabled: true,
    });
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
