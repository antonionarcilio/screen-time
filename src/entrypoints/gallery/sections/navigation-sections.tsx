import { GlobeIcon, TagIcon, TrendingUpIcon } from 'lucide-react';
import { SIDEBAR_MENU_BUTTON_CLASS } from '@/ui/features/options-navigation/sidebar-menu-button-class';
import { Button } from '@/ui/components/ui/button';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from '@/ui/components/ui/sidebar';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/ui/components/ui/tooltip';
import { GallerySection } from '../GallerySection';

const MENU_ENTRIES = [
  { label: 'Relatórios', Icon: TrendingUpIcon },
  { label: 'Sites monitorados', Icon: GlobeIcon },
  { label: 'Categorias', Icon: TagIcon },
];

// `collapsible="none"` renders the sidebar in the flow instead of fixed to the viewport.
export function SidebarSection() {
  return (
    <GallerySection identifier="sidebar" title="Sidebar">
      <SidebarProvider className="min-h-0 w-64">
        <Sidebar collapsible="none" className="rounded-md border">
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Seções</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {MENU_ENTRIES.map(({ label, Icon }, index) => (
                    <SidebarMenuItem key={label}>
                      <SidebarMenuButton
                        isActive={index === 0}
                        className={SIDEBAR_MENU_BUTTON_CLASS}
                      >
                        <Icon aria-hidden="true" />
                        {label}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
      </SidebarProvider>
    </GallerySection>
  );
}

// Forced open so the popup is part of the screenshot; it is positioned next to its trigger.
export function TooltipSection() {
  return (
    <GallerySection identifier="tooltip" title="Tooltip">
      <div className="h-20 pt-12">
        <TooltipProvider>
          <Tooltip open>
            <TooltipTrigger asChild>
              <Button variant="outline">Passe o mouse</Button>
            </TooltipTrigger>
            <TooltipContent>Dica de ferramenta</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </GallerySection>
  );
}
