import { limitWarning, warningStartsAt } from './limit-warning';

const MINUTE = 60_000;
const NOW = Date.UTC(2026, 0, 15, 12);

function standing(usageMinutes: number, overrides = {}) {
  return {
    usageMilliseconds: usageMinutes * MINUTE,
    allowanceMilliseconds: 60 * MINUTE,
    enabled: true,
    ...overrides,
  };
}

describe('limitWarning', () => {
  it('has no warning below 80% of the allowance', () => {
    expect(limitWarning(standing(47.9))).toBeNull();
  });

  it('warns from exactly 80% and reports the percent rounded down', () => {
    expect(limitWarning(standing(48))).toEqual({ percentUsed: 80 });
    expect(limitWarning(standing(59.9))).toEqual({ percentUsed: 99 });
  });

  it('has no warning once the allowance is exhausted: the block takes over', () => {
    expect(limitWarning(standing(60))).toBeNull();
    expect(limitWarning(standing(75))).toBeNull();
  });

  it('has no warning for a paused limit', () => {
    expect(limitWarning(standing(55, { enabled: false }))).toBeNull();
  });

  it('follows a raised allowance', () => {
    expect(limitWarning(standing(55, { allowanceMilliseconds: 90 * MINUTE }))).toBeNull();
  });
});

describe('warningStartsAt', () => {
  it('is the moment the usage reaches 80% if time keeps counting', () => {
    expect(warningStartsAt(standing(30), NOW)).toBe(NOW + 18 * MINUTE);
  });

  it('is null when already warning, exhausted or paused', () => {
    expect(warningStartsAt(standing(50), NOW)).toBeNull();
    expect(warningStartsAt(standing(70), NOW)).toBeNull();
    expect(warningStartsAt(standing(10, { enabled: false }), NOW)).toBeNull();
  });
});
