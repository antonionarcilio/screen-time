import { useState, type CSSProperties } from 'react';
import { SectionHeaderSlotContext } from '@/ui/components/SectionHeaderActions';
import { SectionNavigationContext } from '@/ui/components/SectionNavigation';
import { ErrorBoundary } from '@/ui/ErrorBoundary';
import { SidebarInset, SidebarProvider, useSidebar } from '@/ui/components/ui/sidebar';
import { Toaster } from '@/ui/components/ui/sonner';
import { Tabs, TabsContent } from '@/ui/components/ui/tabs';
import { OptionsPageSidebar } from './OptionsPageSidebar';
import { DEFAULT_SECTION_TAB, SECTION_TABS, type SectionTab } from './section-tabs';
import { SectionPageHeader } from './SectionPageHeader';
import type { ScreenTimeDatabase } from '@/storage/database';

// 248px, the width of the prototype sidebar (shadcn defaults to 16rem).
const SIDEBAR_STYLE = { '--sidebar-width': '15.5rem' } as CSSProperties;

function SectionPanel({ tab, database }: { tab: SectionTab; database?: ScreenTimeDatabase }) {
  const [actionsSlot, setActionsSlot] = useState<HTMLElement | null>(null);
  return (
    <TabsContent value={tab.value} className="flex min-h-0 min-w-0 flex-col">
      <SectionPageHeader
        titleMessageName={tab.titleMessageName}
        descriptionMessageName={tab.descriptionMessageName}
        registerActionsSlot={setActionsSlot}
      />
      {/* Only this region scrolls; the header above stays put. */}
      <div className="min-h-0 flex-1 overflow-auto px-7 pb-7">
        {/* One boundary per tab: a crash in Reports must not take Data (export) down with it. */}
        <SectionHeaderSlotContext.Provider value={actionsSlot}>
          <ErrorBoundary recovery="retry">{tab.render(database)}</ErrorBoundary>
        </SectionHeaderSlotContext.Provider>
      </div>
    </TabsContent>
  );
}

// Lives inside SidebarProvider because picking a section must also close the mobile sheet.
function SectionTabs({ database }: { database?: ScreenTimeDatabase }) {
  const [activeTab, setActiveTab] = useState(DEFAULT_SECTION_TAB);
  const { setOpenMobile } = useSidebar();
  const selectTab = (value: string) => {
    setActiveTab(value);
    setOpenMobile(false);
  };
  return (
    // `contents` keeps the sidebar and the inset as direct layout children of the provider.
    <Tabs value={activeTab} onValueChange={selectTab} orientation="vertical" className="contents">
      <OptionsPageSidebar activeTab={activeTab} />
      <SectionNavigationContext.Provider value={selectTab}>
        <SidebarInset className="min-h-0 min-w-0 overflow-hidden">
          {SECTION_TABS.map((tab) => (
            <SectionPanel key={tab.value} tab={tab} database={database} />
          ))}
        </SidebarInset>
      </SectionNavigationContext.Provider>
    </Tabs>
  );
}

/**
 * Options page shell built on shadcn's inset sidebar layout: a fixed full-height sidebar with one
 * tab per section and, beside it, the page heading (sticky) above the scrolling section content.
 * The page itself never scrolls, and it uses the full viewport width.
 *
 * @example mountPage(<OptionsPage />)
 */
export function OptionsPage({ database }: { database?: ScreenTimeDatabase }) {
  return (
    <SidebarProvider className="h-svh overflow-hidden" style={SIDEBAR_STYLE}>
      <SectionTabs database={database} />
      <Toaster />
    </SidebarProvider>
  );
}
