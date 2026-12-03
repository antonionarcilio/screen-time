import { useId } from 'react';
import { SettingRow } from '@/ui/components/SettingRow';
import { NativeSelect } from '@/ui/components/ui/native-select';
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

/** A setting row with a native select on the right for a fixed set of values; the error sits under the row. */
export function ChoiceSettingField(props: ChoiceSettingFieldProps) {
  const selectId = useId();
  return (
    <div>
      <SettingRow title={props.label} description={props.help}>
        <NativeSelect
          id={selectId}
          aria-label={props.label}
          value={props.value}
          onChange={(event) => props.onChange(event.target.value)}
          className="h-[30px] w-[220px] text-[13px]"
        >
          <ChoiceOptions choices={props.choices} />
        </NativeSelect>
      </SettingRow>
      <FieldError id={`${selectId}-error`} message={props.errorMessage} />
    </div>
  );
}
