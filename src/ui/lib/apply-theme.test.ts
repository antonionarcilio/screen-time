import { applyTheme } from './apply-theme';

function stubSystemTheme(dark: boolean) {
  let listener: ((event: { matches: boolean }) => void) | null = null;
  window.matchMedia = ((): unknown => ({
    matches: dark,
    addEventListener: (_type: string, next: typeof listener) => void (listener = next),
    removeEventListener: () => void (listener = null),
  })) as never;
  return { change: (matches: boolean) => listener?.({ matches }) };
}

const isDark = () => document.documentElement.classList.contains('dark');

describe('applyTheme', () => {
  it('forces dark and light regardless of the system', () => {
    stubSystemTheme(false);
    applyTheme('dark');
    expect(isDark()).toBe(true);
    applyTheme('light');
    expect(isDark()).toBe(false);
  });

  it('follows the system, live, until stopped', () => {
    const system = stubSystemTheme(true);
    const stop = applyTheme('system');
    expect(isDark()).toBe(true);
    system.change(false);
    expect(isDark()).toBe(false);
    stop();
    system.change(true);
    expect(isDark()).toBe(false);
  });
});
