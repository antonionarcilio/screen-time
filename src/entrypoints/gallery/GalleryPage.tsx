import { ChartSection, TableSection } from './sections/data-sections';
import {
  ButtonSection,
  InputSection,
  NativeSelectSection,
  SwitchSection,
} from './sections/form-sections';
import {
  CardSection,
  SeparatorSection,
  SheetSection,
  SkeletonSection,
  TabsSection,
} from './sections/layout-sections';
import { SidebarSection, TooltipSection } from './sections/navigation-sections';

/**
 * Every component of `src/ui/components/ui/` in its states, in the theme the page is in. Exists
 * only in the `visual` build; the visual specs screenshot it once per theme.
 *
 * @example mountPage(<GalleryPage />)
 */
export function GalleryPage() {
  return (
    <main className="bg-background text-foreground w-[720px]">
      <ButtonSection />
      <InputSection />
      <NativeSelectSection />
      <SwitchSection />
      <CardSection />
      <SeparatorSection />
      <SkeletonSection />
      <TabsSection />
      <SheetSection />
      <ChartSection />
      <TableSection />
      <SidebarSection />
      <TooltipSection />
    </main>
  );
}
