import { TimerIcon } from 'lucide-react';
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
import { SIDEBAR_MENU_BUTTON_CLASS } from './sidebar-menu-button-class';
import { SECTION_TABS, type SectionTab } from './section-tabs';

function SectionMenuItem({ tab, isActive }: { tab: SectionTab; isActive: boolean }) {
  return (
    // role="none": the tablist may only own tabs, not list items.
    <SidebarMenuItem role="none">
      <SidebarMenuButton asChild isActive={isActive} className={SIDEBAR_MENU_BUTTON_CLASS}>
        <TabsPrimitive.Trigger value={tab.value}>
          <tab.icon aria-hidden="true" />
          {translate(tab.labelMessageName)}
        </TabsPrimitive.Trigger>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function SectionMenu({ activeTab }: { activeTab: string }) {
  return (
    <TabsPrimitive.List asChild aria-label={translate('optionsNavigationLabel')}>
      <SidebarMenu className="gap-0.5">
        {SECTION_TABS.map((tab) => (
          <SectionMenuItem key={tab.value} tab={tab} isActive={tab.value === activeTab} />
        ))}
      </SidebarMenu>
    </TabsPrimitive.List>
  );
}

/**
 * Fixed sidebar of the options page: the logo mark and extension name and one menu entry per section. The
 * entries are Radix tab triggers (rendered through `asChild`), so the surrounding `Tabs` keeps
 * the tab roles and arrow-key navigation. On small screens the sidebar becomes an off-canvas sheet.
 *
 * @example <OptionsPageSidebar activeTab="reports" />
 */
export function OptionsPageSidebar({ activeTab }: { activeTab: string }) {
  return (
    <Sidebar>
      <SidebarHeader className="flex-row items-center gap-2.5 px-4 pt-5 pb-4">
        <span className="flex size-[30px] items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <TimerIcon className="size-4" aria-hidden="true" />
        </span>
        <p className="text-sm font-semibold tracking-[-0.2px]">{translate('extensionName')}</p>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="px-3 py-2">
          <SidebarGroupContent>
            <SectionMenu activeTab={activeTab} />
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
