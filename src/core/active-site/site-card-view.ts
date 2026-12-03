import type { ActiveSiteDescription } from './describe-active-site';

export type SiteCardView =
  | 'unmonitored'
  | 'no-limit'
  | 'within-limit'
  | 'near-limit'
  | 'exhausted-soft'
  | 'exhausted-hard'
  | 'editing';

/**
 * Whether the popup can edit the site's daily minutes: only a monitored site, and only while its
 * limit (if any) is the site's own. A category limit is edited in the Options page.
 *
 * @example canEditSiteLimit(site) // false for an unmonitored site
 */
export function canEditSiteLimit(site: ActiveSiteDescription): boolean {
  if (site.status !== 'monitored' || site.ruleId === null) return false;
  return site.limit === null || site.limit.kind === 'rule';
}

function viewOfLimit(limit: NonNullable<ActiveSiteDescription['limit']>): SiteCardView {
  if (limit.state === 'exhausted') {
    return limit.mode === 'soft' ? 'exhausted-soft' : 'exhausted-hard';
  }
  return limit.state === 'near' ? 'near-limit' : 'within-limit';
}

/**
 * Which of the Active site card's views to draw for a site. "Editing" wins when the user asked to
 * edit and the site can be edited; otherwise the monitoring status and the first-to-exhaust
 * limit's state decide.
 *
 * @example chooseSiteCardView(site, false) // 'near-limit' when 80% of the allowance is used
 */
export function chooseSiteCardView(site: ActiveSiteDescription, editing: boolean): SiteCardView {
  if (site.status === 'unmonitored') return 'unmonitored';
  if (editing && canEditSiteLimit(site)) return 'editing';
  return site.limit === null ? 'no-limit' : viewOfLimit(site.limit);
}
