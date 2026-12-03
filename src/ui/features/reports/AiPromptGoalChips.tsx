import { PROMPT_GOALS } from '@/schemas/ai-prompt-options';
import type { PromptGoal } from '@/core/ai-prompt/prompt-options';
import { translate } from '@/platform/translate';
import { cn } from '@/ui/lib/utils';

const GOAL_LABEL_MESSAGES: Record<PromptGoal, string> = {
  lessDistraction: 'aiPromptGoalLessDistraction',
  planWeek: 'aiPromptGoalPlanWeek',
  patterns: 'aiPromptGoalPatterns',
};

const CHIP_BASE = 'rounded-sm border px-2 py-1 text-xs leading-4 transition-colors';
const CHIP_CHOSEN =
  'bg-sidebar-accent text-sidebar-accent-foreground border-transparent font-semibold';
const CHIP_IDLE = 'bg-background text-foreground hover:bg-muted';

function GoalChip(props: {
  goal: PromptGoal;
  chosen: boolean;
  onChoose: (goal: PromptGoal) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={props.chosen}
      className={cn(CHIP_BASE, props.chosen ? CHIP_CHOSEN : CHIP_IDLE)}
      onClick={() => props.onChoose(props.goal)}
    >
      {translate(GOAL_LABEL_MESSAGES[props.goal])}
    </button>
  );
}

/** The goal of block 9: one chip chosen at a time, each a toggle button (`aria-pressed`). */
export function AiPromptGoalChips(props: {
  goal: PromptGoal;
  onChange: (goal: PromptGoal) => void;
}) {
  return (
    <div
      role="group"
      aria-label={translate('aiPromptGoalTitle')}
      className="flex flex-wrap gap-1.5"
    >
      {PROMPT_GOALS.map((goal) => (
        <GoalChip key={goal} goal={goal} chosen={goal === props.goal} onChoose={props.onChange} />
      ))}
    </div>
  );
}
