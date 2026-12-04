import type { ReactNode } from 'react';
import {
  CompassIcon,
  DatabaseIcon,
  GlobeIcon,
  HourglassIcon,
  SettingsIcon,
  TagIcon,
  TrendingUpIcon,
  type LucideIcon,
} from 'lucide-react';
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
  icon: LucideIcon;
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
    icon: TrendingUpIcon,
    titleMessageName: 'reportsTitle',
    descriptionMessageName: 'reportsDescription',
    render: (database) => <ReportsSection database={database} />,
  },
  {
    value: 'monitored-sites',
    labelMessageName: 'optionsTabMonitoredSites',
    icon: GlobeIcon,
    titleMessageName: 'monitoredSitesTitle',
    descriptionMessageName: 'monitoredSitesDescription',
    render: (database) => <MonitoredSitesSection database={database} />,
  },
  {
    value: 'categories',
    labelMessageName: 'optionsTabCategories',
    icon: TagIcon,
    titleMessageName: 'categoriesTitle',
    descriptionMessageName: 'categoriesDescription',
    render: () => <CategoriesSection />,
  },
  {
    value: 'limits',
    labelMessageName: 'optionsTabLimits',
    icon: HourglassIcon,
    titleMessageName: 'limitsTitle',
    descriptionMessageName: 'limitsDescription',
    render: (database) => <LimitsSection database={database} />,
  },
  {
    value: 'discover',
    labelMessageName: 'optionsTabDiscover',
    icon: CompassIcon,
    titleMessageName: 'discoverTitle',
    descriptionMessageName: 'discoverDescription',
    render: (database) => <DiscoverSection database={database} />,
  },
  {
    value: 'settings',
    labelMessageName: 'optionsTabSettings',
    icon: SettingsIcon,
    titleMessageName: 'settingsTitle',
    descriptionMessageName: 'settingsDescription',
    render: () => <SettingsSection />,
  },
  {
    value: 'data',
    labelMessageName: 'optionsTabData',
    icon: DatabaseIcon,
    titleMessageName: 'dataTitle',
    descriptionMessageName: 'dataDescription',
    render: (database) => <DataSection database={database} />,
  },
];
