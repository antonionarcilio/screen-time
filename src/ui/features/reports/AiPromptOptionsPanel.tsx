import type { PromptAvailability } from '@/core/ai-prompt/prompt-availability';
import { translate } from '@/platform/translate';
import type { AiPromptOptions, AiPromptOptionsChange } from '@/schemas/ai-prompt-options';
import { AiPromptContextField } from './AiPromptContextField';
import { AiPromptGoalChips } from './AiPromptGoalChips';
import { AiPromptSwitchRow } from './AiPromptSwitchRow';

interface AiPromptOptionsPanelProps {
  options: AiPromptOptions;
  availability: PromptAvailability;
  onChange: (change: AiPromptOptionsChange) => void;
}

type SwitchOption =
  | 'compareWithPrevious'
  | 'includeHistory'
  | 'includeSessions'
  | 'includeLimits'
  | 'includeSiteNames';

interface SwitchDefinition {
  option: SwitchOption;
  labelMessage: string;
  captionMessage: string;
  /** The availability flag that enables the switch; absent when it needs no data of its own. */
  availabilityKey?: keyof PromptAvailability;
  unavailableMessage?: string;
}

// In the order of the blocks they control (4 to 8).
const SWITCHES: readonly SwitchDefinition[] = [
  {
    option: 'compareWithPrevious',
    labelMessage: 'aiPromptCompareLabel',
    captionMessage: 'aiPromptCompareCaption',
  },
  {
    option: 'includeHistory',
    labelMessage: 'aiPromptHistoryLabel',
    captionMessage: 'aiPromptHistoryCaption',
    availabilityKey: 'history',
    unavailableMessage: 'aiPromptHistoryUnavailable',
  },
  {
    option: 'includeSessions',
    labelMessage: 'aiPromptSessionsLabel',
    captionMessage: 'aiPromptSessionsCaption',
    availabilityKey: 'sessions',
    unavailableMessage: 'aiPromptSessionsUnavailable',
  },
  {
    option: 'includeLimits',
    labelMessage: 'aiPromptLimitsLabel',
    captionMessage: 'aiPromptLimitsCaption',
    availabilityKey: 'limits',
    unavailableMessage: 'aiPromptLimitsUnavailable',
  },
  {
    option: 'includeSiteNames',
    labelMessage: 'aiPromptSiteNamesLabel',
    captionMessage: 'aiPromptSiteNamesCaption',
  },
];

function unavailableHintOf(definition: SwitchDefinition, availability: PromptAvailability) {
  const { availabilityKey, unavailableMessage } = definition;
  if (availabilityKey === undefined || unavailableMessage === undefined) return undefined;
  return availability[availabilityKey] ? undefined : translate(unavailableMessage);
}

function SwitchRows({ options, availability, onChange }: AiPromptOptionsPanelProps) {
  return SWITCHES.map((definition) => (
    <AiPromptSwitchRow
      key={definition.option}
      label={translate(definition.labelMessage)}
      caption={translate(definition.captionMessage)}
      checked={options[definition.option]}
      unavailableHint={unavailableHintOf(definition, availability)}
      onCheckedChange={(checked) => onChange({ [definition.option]: checked })}
    />
  ));
}

/**
 * The controls of the AI card in the order of the spec's blocks: the switches (4 to 8), the
 * context field (2) and the goal chips (9).
 *
 * @example <AiPromptOptionsPanel options={options} availability={availability} onChange={change} />
 */
export function AiPromptOptionsPanel(props: AiPromptOptionsPanelProps) {
  const { options, onChange } = props;
  return (
    <div className="flex w-full flex-col gap-3 lg:w-[300px] lg:shrink-0">
      <h4 className="text-[13px] leading-4 font-semibold">{translate('aiPromptOptionsTitle')}</h4>
      <SwitchRows {...props} />
      <AiPromptContextField value={options.context} onChange={(context) => onChange({ context })} />
      <h4 className="text-[13px] leading-4 font-semibold">{translate('aiPromptGoalTitle')}</h4>
      <AiPromptGoalChips goal={options.goal} onChange={(goal) => onChange({ goal })} />
      <p className="text-muted-foreground text-xs">{translate('aiPromptGoalCaption')}</p>
    </div>
  );
}
