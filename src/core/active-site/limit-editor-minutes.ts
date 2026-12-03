import { MAXIMUM_ALLOWANCE_MINUTES, MINIMUM_ALLOWANCE_MINUTES } from '@/schemas/limit';
import type { ActiveSiteDescription } from './describe-active-site';

const MILLISECONDS_PER_MINUTE = 60_000;

/** The quick choices of the popup's limit editor. */
export const ALLOWANCE_CHIP_MINUTES = [15, 30, 60, 120] as const;
/** What a site with no limit starts at when the user opens the editor. */
export const DEFAULT_EDITOR_MINUTES = 30;
export const EDITOR_STEP_MINUTES = 5;
export const EDITOR_MINIMUM_MINUTES = MINIMUM_ALLOWANCE_MINUTES;
export const EDITOR_MAXIMUM_MINUTES = MAXIMUM_ALLOWANCE_MINUTES;

/**
 * The minutes the editor opens with: the site limit's own allowance, or the default for a site
 * without one.
 *
 * @example initialEditorMinutes(site) // 60
 */
export function initialEditorMinutes(site: ActiveSiteDescription): number {
  return site.limit?.baseAllowanceMinutes ?? DEFAULT_EDITOR_MINUTES;
}

/**
 * Time left today if the allowance were `minutes`: the extra minutes already granted today stay
 * on top, and the result never goes below zero.
 *
 * @example remainingWithMinutes(site, 60) // what the editor's summary shows
 */
export function remainingWithMinutes(site: ActiveSiteDescription, minutes: number): number {
  const grantedMilliseconds = site.limit
    ? site.limit.allowanceMilliseconds - site.limit.baseAllowanceMinutes * MILLISECONDS_PER_MINUTE
    : 0;
  const allowance = minutes * MILLISECONDS_PER_MINUTE + grantedMilliseconds;
  return Math.max(0, allowance - site.usedTodayMilliseconds);
}
