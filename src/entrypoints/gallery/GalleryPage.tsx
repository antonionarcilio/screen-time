import { AiPromptCardNoDataSection, AiPromptCardSection } from './sections/ai-prompt-sections';
import {
  CheckboxSection,
  SectionCardSection,
  StatSection,
  StepProgressSection,
  StepperSection,
} from './sections/composed-sections';
import {
  DiscoverEmptySection,
  DiscoverRowsSection,
  MonitoredSitesEmptySection,
} from './sections/feature-sections';
import { ChartSection, TableSection } from './sections/data-sections';
import {
  AlertSection,
  BadgeSection,
  DialogSection,
  ProgressSection,
  ToastSection,
} from './sections/feedback-sections';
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
import { PopupSections } from './sections/popup-sections';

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
      <BadgeSection />
      <ProgressSection />
      <AlertSection />
      <DialogSection />
      <ToastSection />
      <CheckboxSection />
      <StepperSection />
      <StepProgressSection />
      <StatSection />
      <SectionCardSection />
      <PopupSections />
      <MonitoredSitesEmptySection />
      <DiscoverEmptySection />
      <AiPromptCardSection />
      <AiPromptCardNoDataSection />
      <DiscoverRowsSection />
    </main>
  );
}
