import { DiscoverEmptyState } from '@/ui/features/discover/DiscoverEmptyState';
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
