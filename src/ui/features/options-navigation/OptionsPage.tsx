import { translate } from '@/platform/translate';
import { MonitoredSitesSection } from '@/ui/features/monitored-sites/MonitoredSitesSection';
import { SettingsSection } from '@/ui/features/settings/SettingsSection';
import { ReportsSection } from '@/ui/features/reports/ReportsSection';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/ui/tabs';
import type { ScreenTimeDatabase } from '@/storage/database';

/**
 * Options page shell: one tab per section. Later issues of #1 (categories, data) add
 * their section as one more entry here.
 */
export function OptionsPage({ database }: { database?: ScreenTimeDatabase }) {
  return (
    <Tabs defaultValue="reports" className="gap-6">
      <TabsList aria-label={translate('optionsNavigationLabel')}>
        <TabsTrigger value="reports">{translate('optionsTabReports')}</TabsTrigger>
        <TabsTrigger value="monitored-sites">{translate('optionsTabMonitoredSites')}</TabsTrigger>
        <TabsTrigger value="settings">{translate('optionsTabSettings')}</TabsTrigger>
      </TabsList>
      <TabsContent value="reports">
        <ReportsSection database={database} />
      </TabsContent>
      <TabsContent value="monitored-sites">
        <MonitoredSitesSection />
      </TabsContent>
      <TabsContent value="settings">
        <SettingsSection />
      </TabsContent>
    </Tabs>
  );
}
