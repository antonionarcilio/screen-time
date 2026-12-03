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
