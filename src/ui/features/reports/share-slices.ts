import type { CategoryTotal, SiteTotal } from '@/core/reporting/range-report';
import { categoryKeyOf } from '@/core/reporting/stacked-days';
import { translate } from '@/platform/translate';

export interface ShareSlice {
  key: string;
  label: string;
  /** Any CSS color, including `var(--chart-1)`. */
  color: string;
  totalMilliseconds: number;
  /** False for a slice that stands for several items (the folded "Other"); it cannot be picked. */
  selectable?: boolean;
}

// More slices than this make a pie unreadable, so the tail is folded into "Other".
const MAX_SITE_SLICES = 6;
// The prototype's series order (green, blue, rose, amber, olive); sites past the fifth, and the
// folded "Other", share one neutral gray.
const SITE_COLORS = [
  'var(--category-green)',
  'var(--category-blue)',
  'var(--category-rose)',
  'var(--category-amber)',
  'var(--category-olive)',
];
const NEUTRAL_COLOR = 'var(--chart-neutral)';
const OTHER_KEY = 'other';

/** The color of the site at `index` of the ranking; bars and the share chart agree on it. */
export function siteColorAt(index: number): string {
  return SITE_COLORS[index] ?? NEUTRAL_COLOR;
}

function foldTail(slices: ShareSlice[]): ShareSlice[] {
  if (slices.length <= MAX_SITE_SLICES) return slices;
  const head = slices.slice(0, MAX_SITE_SLICES - 1);
  const tailTotal = slices
    .slice(MAX_SITE_SLICES - 1)
    .reduce((sum, slice) => sum + slice.totalMilliseconds, 0);
  const other = {
    key: OTHER_KEY,
    label: translate('reportsShareOther'),
    color: NEUTRAL_COLOR,
    totalMilliseconds: tailTotal,
    selectable: false,
  };
  return [...head, other];
}

/** Largest sites with a color each; the smallest are summed into one "Other" slice. */
export function toSiteSlices(sites: readonly SiteTotal[]): ShareSlice[] {
  const slices = sites.map((site, index) => ({
    key: site.siteKey,
    label: site.displayName,
    color: siteColorAt(index),
    totalMilliseconds: site.totalMilliseconds,
  }));
  return foldTail(slices);
}

/** One slice per category in its own color; uncategorized time is a neutral "Uncategorized" slice. */
export function toCategorySlices(categories: readonly CategoryTotal[]): ShareSlice[] {
  return categories.map((category) => ({
    key: categoryKeyOf(category.categoryId),
    label: category.name ?? translate('categoryUncategorized'),
    color: category.color ?? NEUTRAL_COLOR,
    totalMilliseconds: category.totalMilliseconds,
  }));
}
