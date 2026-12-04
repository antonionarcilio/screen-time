import { buildSiteVariation } from '@/core/observation/observed-variation';
import { openScreenTimeDatabase } from '@/storage/database';
import type { DiscoverSite } from '@/storage/discover-query';
import { DiscoverEmptyState } from '@/ui/features/discover/DiscoverEmptyState';
import { DiscoverTable } from '@/ui/features/discover/DiscoverTable';
import { SitesEmptyState } from '@/ui/features/monitored-sites/SitesEmptyState';
import { GallerySection } from '../GallerySection';

// Feature components that the seeded Options page cannot show (the seed always has data), drawn by
// props so the empty states get a baseline too.
export function MonitoredSitesEmptySection() {
  return (
    <GallerySection identifier="monitored-sites-empty" title="Monitored sites (empty state)">
      <div className="w-full">
        <SitesEmptyState onAdd={() => undefined} />
      </div>
    </GallerySection>
  );
}

// The Discover empty states depend on the observed data, which the seed always fills: by props.
export function DiscoverEmptySection() {
  return (
    <GallerySection identifier="discover-empty" title="Discover (empty states)">
      <div className="flex w-full flex-col gap-4">
        <DiscoverEmptyState period="retained" />
        <DiscoverEmptyState period="last7days" />
      </div>
    </GallerySection>
  );
}

const MINUTE = 60_000;

function site(hostname: string, weeklyMinutes: number[]): DiscoverSite {
  const weekly = weeklyMinutes.map((minutes) => minutes * MINUTE);
  return {
    hostname,
    milliseconds: (weekly[weekly.length - 1] ?? 0) + (weekly[weekly.length - 2] ?? 0),
    variation: buildSiteVariation(weekly),
  };
}

// One row per state of the table: new, growing, shrinking, already monitored and already excluded.
const DISCOVER_ROW_SITES = [
  site('notion.so', [0, 0, 5, 45]),
  site('canva.com', [20, 20, 25, 32]),
  site('medium.com', [18, 18, 14, 12]),
  site('whatsapp.com', [12, 12, 12, 12]),
  site('pinterest.com', [12, 8, 8, 4]),
];

const MONITORED_RULE = {
  id: 'rule-whatsapp',
  hostnamePattern: 'whatsapp.com',
  displayName: 'WhatsApp',
  enabled: true,
} as const;

// The rows of the Discover table by props, because the seed cannot hold a site that is both observed and
// monitored or excluded (the tracker never records those, but time recorded earlier stays).
export function DiscoverRowsSection() {
  return (
    <GallerySection identifier="discover-rows" title="Discover (row states)" wide>
      <div className="w-full">
        <DiscoverTable
          sites={DISCOVER_ROW_SITES}
          rules={[MONITORED_RULE]}
          excludedHostnames={['pinterest.com']}
          database={openScreenTimeDatabase()}
        />
      </div>
    </GallerySection>
  );
}
