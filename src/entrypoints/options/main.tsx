import { MonitoredSitesSection } from '@/ui/features/monitored-sites/MonitoredSitesSection';
import { SettingsSection } from '@/ui/features/settings/SettingsSection';
import { mountPage } from '@/ui/mount';

// Reports, Categories and Data arrive with their own issues of #1.
mountPage(
  <div className="flex flex-col gap-6">
    <MonitoredSitesSection />
    <SettingsSection />
  </div>,
);
