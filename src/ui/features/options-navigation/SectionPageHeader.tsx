import { useId, type ComponentProps } from 'react';
import { InfoIcon } from 'lucide-react';
import { translate } from '@/platform/translate';
import { SidebarTrigger } from '@/ui/components/ui/sidebar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/components/ui/tooltip';

type InfoTriggerProps = ComponentProps<'button'> & { descriptionId: string };

interface SectionPageHeaderProps {
  titleMessageName: string;
  descriptionMessageName: string;
  /** Receives the element where the section puts its actions (see SectionHeaderActions). */
  registerActionsSlot?: (element: HTMLElement | null) => void;
}

// Spreads the props Radix injects through `asChild` (ref, handlers, data-state); without them the
// tooltip never opens. aria-describedby comes last so the hidden description stays attached while
// the tooltip is closed too.
function InfoTrigger({ descriptionId, ...triggerProps }: InfoTriggerProps) {
  return (
    <button
      type="button"
      {...triggerProps}
      aria-label={translate('optionsPageInfoLabel')}
      aria-describedby={descriptionId}
      className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 rounded-full focus-visible:ring-[3px] focus-visible:outline-none"
    >
      <InfoIcon className="size-5" aria-hidden="true" />
    </button>
  );
}

function InfoButton({ descriptionMessageName }: { descriptionMessageName: string }) {
  const descriptionId = useId();
  const description = translate(descriptionMessageName);
  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <InfoTrigger descriptionId={descriptionId} />
        </TooltipTrigger>
        <TooltipContent className="max-w-xs">{description}</TooltipContent>
      </Tooltip>
      <span id={descriptionId} className="sr-only">
        {description}
      </span>
    </>
  );
}

/**
 * Sticky heading of the active options tab, with the sidebar trigger on small screens. The description is not shown inline: it sits in a tooltip on
 * the info button, and a visually hidden copy keeps it reachable by screen readers at all times
 * (Radix only wires aria-describedby while the tooltip is open).
 *
 * @example <SectionPageHeader titleMessageName="reportsTitle" descriptionMessageName="reportsDescription" />
 */
export function SectionPageHeader(props: SectionPageHeaderProps) {
  const { titleMessageName, descriptionMessageName, registerActionsSlot } = props;
  return (
    <header className="sticky top-0 z-10 flex shrink-0 items-center gap-2 bg-background px-7 pt-7 pb-5">
      <SidebarTrigger className="-ml-2 md:hidden" />
      <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.2px]">
        {translate(titleMessageName)}
      </h1>
      <InfoButton descriptionMessageName={descriptionMessageName} />
      <div ref={registerActionsSlot} className="ml-auto flex items-center gap-2" />
    </header>
  );
}
