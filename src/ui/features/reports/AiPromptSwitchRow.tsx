import { useId } from 'react';
import { Switch } from '@/ui/components/ui/switch';

interface AiPromptSwitchRowProps {
  label: string;
  /** What turning the switch on adds, "Block N · ...". */
  caption: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** When set, the switch is disabled and this explains why, in place of the caption. */
  unavailableHint?: string;
}

/**
 * One switch of the AI card: label, switch and a line saying what it changes. A switch with no
 * data behind it shows as off and disabled, with the reason, and keeps the stored choice.
 *
 * @example <AiPromptSwitchRow label="Include sessions" caption="Block 6 · ..." checked onCheckedChange={save} />
 */
export function AiPromptSwitchRow(props: AiPromptSwitchRowProps) {
  const identifier = useId();
  const unavailable = props.unavailableHint !== undefined;
  return (
    <div className="flex flex-col gap-[3px]">
      <div className="flex items-center justify-between gap-2.5">
        <label htmlFor={identifier} className="text-[13px] leading-4">
          {props.label}
        </label>
        <Switch
          id={identifier}
          checked={!unavailable && props.checked}
          disabled={unavailable}
          onCheckedChange={props.onCheckedChange}
        />
      </div>
      <p className="text-muted-foreground text-xs">{props.unavailableHint ?? props.caption}</p>
    </div>
  );
}
