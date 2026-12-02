import type { ReactNode } from 'react';
import { CategoriesSection } from '@/ui/features/categories/CategoriesSection';
import { MonitoredSitesSection } from '@/ui/features/monitored-sites/MonitoredSitesSection';
import { LimitsSection } from '@/ui/features/limits/LimitsSection';
import { DataSection } from '@/ui/features/data/DataSection';
import { DiscoverSection } from '@/ui/features/discover/DiscoverSection';
import { SettingsSection } from '@/ui/features/settings/SettingsSection';
import { ReportsSection } from '@/ui/features/reports/ReportsSection';
import type { ScreenTimeDatabase } from '@/storage/database';

export interface SectionTab {
  value: string;
  labelMessageName: string;
  titleMessageName: string;
  descriptionMessageName: string;
  render: (database: ScreenTimeDatabase | undefined) => ReactNode;
}

/** Section shown when the options page opens. */
export const DEFAULT_SECTION_TAB = 'reports';

// One entry per section; later issues add theirs here.
export const SECTION_TABS: SectionTab[] = [
  {
    value: 'reports',
    labelMessageName: 'optionsTabReports',
    titleMessageName: 'reportsTitle',
    descriptionMessageName: 'reportsDescription',
    render: (database) => <ReportsSection database={database} />,
  },
  {
    value: 'monitored-sites',
    labelMessageName: 'optionsTabMonitoredSites',
    titleMessageName: 'monitoredSitesTitle',
    descriptionMessageName: 'monitoredSitesDescription',
    render: () => <MonitoredSitesSection />,
  },
  {
    value: 'categories',
    labelMessageName: 'optionsTabCategories',
    titleMessageName: 'categoriesTitle',
    descriptionMessageName: 'categoriesDescription',
    render: () => <CategoriesSection />,
  },
  {
    value: 'limits',
    labelMessageName: 'optionsTabLimits',
    titleMessageName: 'limitsTitle',
    descriptionMessageName: 'limitsDescription',
    render: (database) => <LimitsSection database={database} />,
  },
  {
    value: 'discover',
    labelMessageName: 'optionsTabDiscover',
    titleMessageName: 'discoverTitle',
    descriptionMessageName: 'discoverDescription',
    render: (database) => <DiscoverSection database={database} />,
  },
  {
    value: 'settings',
    labelMessageName: 'optionsTabSettings',
    titleMessageName: 'settingsTitle',
    descriptionMessageName: 'settingsDescription',
    render: () => <SettingsSection />,
  },
  {
    value: 'data',
    labelMessageName: 'optionsTabData',
    titleMessageName: 'dataTitle',
    descriptionMessageName: 'dataDescription',
    render: (database) => <DataSection database={database} />,
  },
];
