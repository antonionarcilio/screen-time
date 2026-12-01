import { MonitoredSitesSection } from '@/ui/features/monitored-sites/MonitoredSitesSection';
import { mountPage } from '@/ui/mount';

// Only the Monitored sites section exists so far; Reports, Categories, Settings and Data arrive
// with their own issues of #1.
mountPage(<MonitoredSitesSection />);
