import { useId } from 'react';
import { Label } from '@/ui/components/ui/label';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';

export interface Choice {
  value: string;
  label: string;
  /** A reserved value is listed so the user knows it is coming, but cannot be picked. */
  disabled?: boolean;
}

interface ChoiceSettingFieldProps {
  label: string;
  help?: string;
  value: string;
  choices: Choice[];
  errorMessage?: string;
  onChange: (value: string) => void;
}

function ChoiceOptions({ choices }: { choices: Choice[] }) {
  return choices.map((choice) => (
    <option key={choice.value} value={choice.value} disabled={choice.disabled}>
      {choice.label}
    </option>
  ));
}

/** Labelled native select for a setting with a fixed set of values, with help and error text. */
export function ChoiceSettingField(props: ChoiceSettingFieldProps) {
  const selectId = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={selectId}>{props.label}</Label>
      <select
        id={selectId}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        className="border-input bg-background h-9 w-full max-w-xs rounded-md border px-3 text-sm"
      >
        <ChoiceOptions choices={props.choices} />
      </select>
      {props.help && <p className="text-muted-foreground text-sm">{props.help}</p>}
      <FieldError id={`${selectId}-error`} message={props.errorMessage} />
    </div>
  );
}
