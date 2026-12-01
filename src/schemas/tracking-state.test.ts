import { parseOrThrow } from './parse-or-throw';
import { trackingStateSchema } from './tracking-state';

describe('stored tracking state', () => {
  it('reads a state saved before observed sites existed', () => {
    const saved = {
      focusedTab: { windowId: 1, tabId: 2, monitoredHostname: 'facebook.com' },
      openInterval: { hostname: 'facebook.com', startedAt: 10 },
      idle: false,
      locked: false,
      windowFullscreen: false,
    };

    expect(trackingStateSchema.parse(saved)).toMatchObject({
      focusedTab: { monitoredHostname: 'facebook.com', observedHostname: null },
      openObservedSession: null,
    });
  });

  it('rejects an observed hostname that is an address, naming it and the expected shape', () => {
    const saved = {
      focusedTab: {
        windowId: 1,
        tabId: 2,
        monitoredHostname: null,
        observedHostname: 'https://a.com/x',
      },
      openInterval: null,
    };

    expect(() => parseOrThrow(trackingStateSchema, saved, 'tracking state')).toThrow(
      /got "https:\/\/a.com\/x", expected a normalized hostname/,
    );
  });
});
