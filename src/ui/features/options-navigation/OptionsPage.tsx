import type { ReactNode } from 'react';
import { translate } from '@/platform/translate';
import { ErrorBoundary } from '@/ui/ErrorBoundary';
import { CategoriesSection } from '@/ui/features/categories/CategoriesSection';
import { MonitoredSitesSection } from '@/ui/features/monitored-sites/MonitoredSitesSection';
import { LimitsSection } from '@/ui/features/limits/LimitsSection';
import { DataSection } from '@/ui/features/data/DataSection';
import { DiscoverSection } from '@/ui/features/discover/DiscoverSection';
import { SettingsSection } from '@/ui/features/settings/SettingsSection';
import { ReportsSection } from '@/ui/features/reports/ReportsSection';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/ui/tabs';
import type { ScreenTimeDatabase } from '@/storage/database';

interface SectionTab {
  value: string;
  labelMessageName: string;
  render: (database: ScreenTimeDatabase | undefined) => ReactNode;
}

// One entry per section; later issues add theirs here.
const SECTION_TABS: SectionTab[] = [
  {
    value: 'reports',
    labelMessageName: 'optionsTabReports',
    render: (database) => <ReportsSection database={database} />,
  },
  {
    value: 'monitored-sites',
    labelMessageName: 'optionsTabMonitoredSites',
    render: () => <MonitoredSitesSection />,
  },
  {
    value: 'categories',
    labelMessageName: 'optionsTabCategories',
    render: () => <CategoriesSection />,
  },
  {
    value: 'limits',
    labelMessageName: 'optionsTabLimits',
    render: (database) => <LimitsSection database={database} />,
  },
  {
    value: 'discover',
    labelMessageName: 'optionsTabDiscover',
    render: (database) => <DiscoverSection database={database} />,
  },
  {
    value: 'settings',
    labelMessageName: 'optionsTabSettings',
    render: () => <SettingsSection />,
  },
  {
    value: 'data',
    labelMessageName: 'optionsTabData',
    render: (database) => <DataSection database={database} />,
  },
];

/** Options page shell: one tab per section. */
export function OptionsPage({ database }: { database?: ScreenTimeDatabase }) {
  return (
    <Tabs defaultValue="reports" className="mx-auto w-full max-w-[1200px] gap-6">
      <TabsList aria-label={translate('optionsNavigationLabel')}>
        {SECTION_TABS.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value}>
            {translate(tab.labelMessageName)}
          </TabsTrigger>
        ))}
      </TabsList>
      {SECTION_TABS.map((tab) => (
        <TabsContent key={tab.value} value={tab.value}>
          {/* One boundary per tab: a crash in Reports must not take Data (export) down with it. */}
          <ErrorBoundary recovery="retry">{tab.render(database)}</ErrorBoundary>
        </TabsContent>
      ))}
    </Tabs>
  );
}
