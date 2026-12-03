import type { ActiveSiteLimit } from '@/core/active-site/active-site-limit';
import { translate } from '@/platform/translate';
import { translateDuration } from '@/ui/lib/translate-duration';

const MILLISECONDS_PER_MINUTE = 60_000;

/** The limit's own allowance as the popup writes it, such as "1h". */
export function baseAllowanceText(limit: ActiveSiteLimit): string {
  return translateDuration(limit.baseAllowanceMinutes * MILLISECONDS_PER_MINUTE);
}

/**
 * Which budget a limit is and how long: "Site limit · 1h" or "Category limit · 2h", with the mode
 * ("Soft" or "Hard") appended when `withMode` is set.
 *
 * @example limitScopeText(limit, true) // "Site limit · 1h · Soft"
 */
export function limitScopeText(limit: ActiveSiteLimit, withMode: boolean): string {
  const duration = baseAllowanceText(limit);
  const suffix = withMode ? '' : 'Short';
  const key = limit.kind === 'rule' ? 'popupLimitScopeSite' : 'popupLimitScopeCategory';
  if (!withMode) return translate(`${key}${suffix}`, [duration]);
  const mode = translate(limit.mode === 'soft' ? 'popupModeSoft' : 'popupModeHard');
  return translate(key, [duration, mode]);
}

/** Share of the allowance used, a whole percent from 0 to 100 (rounded down, so 100 means spent). */
export function percentUsed(limit: ActiveSiteLimit): number {
  if (limit.allowanceMilliseconds <= 0) return 100;
  return Math.min(100, Math.floor((limit.usedMilliseconds * 100) / limit.allowanceMilliseconds));
}
