import { translate } from '@/platform/translate';

/**
 * "in the last 7 days" for a range that ends today, "in the period" otherwise (a range in the
 * past is not "the last" anything).
 *
 * @example describeWindow(7, true) // "nos últimos 7 dias"
 */
export function describeWindow(dayCount: number, endsToday: boolean): string {
  if (!endsToday || dayCount <= 1) return translate('reportsWindowPeriod');
  return translate('reportsWindowLastDays', [String(dayCount)]);
}
