export interface OverrideRecord {
  limitId: string;
  day: string;
  kind: 'extra-minutes' | 'ignore-for-today';
}

function overridesOfLimitToday(
  overrides: readonly OverrideRecord[],
  limitId: string,
  today: string,
): OverrideRecord[] {
  return overrides.filter((override) => override.limitId === limitId && override.day === today);
}

/**
 * The minutes granted today on top of a limit's allowance: one grant of the limit's extra minutes
 * per "more N minutes" taken today. Grants of other days or other limits never count.
 *
 * @example extraMinutesGrantedToday(overrides, { id: 'a', extraMinutes: 5 }, '2026-01-15') // 10 after two grants
 */
export function extraMinutesGrantedToday(
  overrides: readonly OverrideRecord[],
  limit: { id: string; extraMinutes: number },
  today: string,
): number {
  const grants = overridesOfLimitToday(overrides, limit.id, today);
  return grants.filter((override) => override.kind === 'extra-minutes').length * limit.extraMinutes;
}

/** True when the user chose "ignore for today" for this limit today: it is not enforced until midnight. */
export function isIgnoredToday(
  overrides: readonly OverrideRecord[],
  limitId: string,
  today: string,
): boolean {
  return overridesOfLimitToday(overrides, limitId, today).some(
    (override) => override.kind === 'ignore-for-today',
  );
}
