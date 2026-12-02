import { Tabs as TabsPrimitive } from 'radix-ui';
import { translate } from '@/platform/translate';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/ui/components/ui/sidebar';
import { SECTION_TABS, type SectionTab } from './section-tabs';

function SectionMenuItem({ tab, isActive }: { tab: SectionTab; isActive: boolean }) {
  return (
    // role="none": the tablist may only own tabs, not list items.
    <SidebarMenuItem role="none">
      <SidebarMenuButton asChild isActive={isActive}>
        <TabsPrimitive.Trigger value={tab.value}>
          {translate(tab.labelMessageName)}
        </TabsPrimitive.Trigger>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function SectionMenu({ activeTab }: { activeTab: string }) {
  return (
    <TabsPrimitive.List asChild aria-label={translate('optionsNavigationLabel')}>
      <SidebarMenu>
        {SECTION_TABS.map((tab) => (
          <SectionMenuItem key={tab.value} tab={tab} isActive={tab.value === activeTab} />
        ))}
      </SidebarMenu>
    </TabsPrimitive.List>
  );
}

/**
 * Fixed sidebar of the options page: the extension name and one menu entry per section. The
 * entries are Radix tab triggers (rendered through `asChild`), so the surrounding `Tabs` keeps
 * the tab roles and arrow-key navigation. On small screens the sidebar becomes an off-canvas sheet.
 *
 * @example <OptionsPageSidebar activeTab="reports" />
 */
export function OptionsPageSidebar({ activeTab }: { activeTab: string }) {
  return (
    <Sidebar variant="inset">
      <SidebarHeader>
        <p className="px-2 py-1 text-base font-semibold">{translate('extensionName')}</p>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SectionMenu activeTab={activeTab} />
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
