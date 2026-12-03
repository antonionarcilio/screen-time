import type { ActiveSiteDescription } from '@/core/active-site/describe-active-site';
import { translate } from '@/platform/translate';
import { Badge } from '@/ui/components/ui/badge';
import type { SiteCardView } from '@/core/active-site/site-card-view';

type StatusBadge = { tone: 'success' | 'warning' | 'danger' | 'neutral'; messageName: string };

const STATUS_BADGES: Record<SiteCardView, StatusBadge> = {
  unmonitored: { tone: 'neutral', messageName: 'popupBadgeUnmonitored' },
  'no-limit': { tone: 'success', messageName: 'popupBadgeMonitored' },
  'within-limit': { tone: 'success', messageName: 'popupBadgeMonitored' },
  editing: { tone: 'success', messageName: 'popupBadgeMonitored' },
  'near-limit': { tone: 'warning', messageName: 'popupBadgeNearLimit' },
  'exhausted-soft': { tone: 'danger', messageName: 'popupBadgeLimitReached' },
  'exhausted-hard': { tone: 'danger', messageName: 'popupBadgeLimitReached' },
};

/** The hostname with its category and status badges; the status follows the card's view. */
export function SiteCardHeader({
  site,
  view,
}: {
  site: ActiveSiteDescription;
  view: SiteCardView;
}) {
  const status = STATUS_BADGES[view];
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="truncate text-[13px] leading-tight font-semibold">{site.hostname}</span>
      <div className="flex shrink-0 items-center gap-1.5">
        {site.category && <Badge className="leading-tight">{site.category.name}</Badge>}
        <Badge tone={status.tone} className="leading-tight">
          {translate(status.messageName)}
        </Badge>
      </div>
    </div>
  );
}
