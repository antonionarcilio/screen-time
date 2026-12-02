import { addMonitoringRule } from './monitoring-rule-repository';
import {
  addExcludedHostname,
  listExcludedHostnames,
  onExcludedHostnamesChanged,
  removeExcludedHostname,
} from './exclusion-list-repository';
import { vi } from 'vitest';

describe('exclusion list repository', () => {
  it('starts empty and stores hostnames normalized', async () => {
    expect(await listExcludedHostnames()).toEqual([]);
    expect(await addExcludedHostname(' WWW.Bank.com ')).toBe('bank.com');
    expect(await listExcludedHostnames()).toEqual(['bank.com']);
  });

  it.each(['https://bank.com/', 'bank', '', 'a b.com'])(
    'rejects %j naming the value and the expected shape',
    async (typed) => {
      await expect(addExcludedHostname(typed)).rejects.toThrow(
        `got ${JSON.stringify(typed)}, expected a hostname like`,
      );
    },
  );

  it('rejects a duplicate after normalization', async () => {
    await addExcludedHostname('bank.com');
    await expect(addExcludedHostname('WWW.bank.com')).rejects.toThrow(
      /Duplicate excluded hostname/,
    );
  });

  it('rejects a hostname that a monitored rule covers, enabled or paused', async () => {
    await addMonitoringRule({ hostnamePattern: 'm.shop.com', displayName: 'Shop', enabled: false });
    await expect(addExcludedHostname('shop.com')).rejects.toThrow(/m\.shop\.com/);
    expect(await listExcludedHostnames()).toEqual([]);
  });

  it('allows a hostname below a monitored rule', async () => {
    await addMonitoringRule({ hostnamePattern: 'shop.com', displayName: 'Shop', enabled: true });
    expect(await addExcludedHostname('pay.shop.com')).toBe('pay.shop.com');
  });

  it('removes a hostname and rejects an unknown one', async () => {
    await addExcludedHostname('bank.com');
    await removeExcludedHostname('bank.com');
    expect(await listExcludedHostnames()).toEqual([]);
    await expect(removeExcludedHostname('bank.com')).rejects.toThrow(/Unknown excluded hostname/);
  });

  it('keeps simultaneous additions', async () => {
    await Promise.all([addExcludedHostname('a.com'), addExcludedHostname('b.com')]);
    expect((await listExcludedHostnames()).sort()).toEqual(['a.com', 'b.com']);
  });

  it('notifies subscribers of changes', async () => {
    const listener = vi.fn();
    const stop = onExcludedHostnamesChanged(listener);
    await addExcludedHostname('bank.com');
    await vi.waitFor(() => expect(listener).toHaveBeenCalled());
    stop();
  });
});
