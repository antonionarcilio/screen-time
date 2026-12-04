import { ArrowDownRightIcon, ArrowUpRightIcon, MinusIcon, type LucideIcon } from 'lucide-react';
import type { DayComparison } from '@/core/reporting/day-comparison';
import { translate } from '@/platform/translate';
import type { DeltaTone } from './DeltaBadge';

export interface BadgeContent {
  icon: LucideIcon;
  tone: DeltaTone;
  text: string;
}

/** The sign and number of a change: "+12%", "−5%" (a true minus sign) or "0%". */
export function signedPercent(comparison: DayComparison): string {
  if (comparison.direction === 'up') return `+${comparison.percent}%`;
  if (comparison.direction === 'down') return `−${comparison.percent}%`;
  return '0%';
}

/**
 * A change against an earlier period as a badge: the percent and what it is against, in green with
 * an arrow when time moved, muted when it did not move or there was nothing to compare with.
 *
 * @example describeComparison({ direction: 'up', percent: 12 }, 'reportsDeltaVsYesterday')
 */
export function describeComparison(comparison: DayComparison, againstMessageName: string) {
  if (comparison.direction === 'unavailable') {
    return {
      icon: MinusIcon,
      tone: 'neutral',
      text: translate('reportsDeltaUnavailable'),
    } as const;
  }
  const moved = comparison.direction !== 'same';
  const icon = comparison.direction === 'down' ? ArrowDownRightIcon : ArrowUpRightIcon;
  return {
    icon: moved ? icon : MinusIcon,
    tone: moved ? 'success' : 'neutral',
    text: translate(againstMessageName, [signedPercent(comparison)]),
  } as const;
}
