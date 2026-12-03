import { useId, type FormEvent } from 'react';
import { translate } from '@/platform/translate';
import { SettingRow } from '@/ui/components/SettingRow';
import { Button } from '@/ui/components/ui/button';
import { Input } from '@/ui/components/ui/input';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import type { SaveOutcome } from './use-idle-threshold-form';

interface NumberSettingFormProps {
  label: string;
  help: string;
  saveLabel: string;
  saveVariant?: 'default' | 'outline';
  form: {
    typed: string;
    setTyped: (typed: string) => void;
    outcome: SaveOutcome;
    errorMessage?: string;
    submit: (event: FormEvent) => void | Promise<void>;
  };
}

function SaveFeedback(props: { errorId: string; form: NumberSettingFormProps['form'] }) {
  const { form } = props;
  return (
    <div className="flex flex-col gap-1 pt-2">
      <FieldError id={props.errorId} message={form.errorMessage} />
      {form.outcome.kind === 'saved' && (
        <p role="status" className="text-muted-foreground text-xs">
          {translate('settingsSaved')}
        </p>
      )}
    </div>
  );
}

function NumberInput(props: NumberSettingFormProps & { inputId: string; errorId: string }) {
  const { form } = props;
  return (
    <Input
      id={props.inputId}
      inputMode="numeric"
      aria-label={props.label}
      className="h-[30px] w-20 text-[13px]"
      value={form.typed}
      aria-invalid={form.errorMessage !== undefined}
      aria-describedby={form.errorMessage ? props.errorId : undefined}
      onChange={(event) => form.setTyped(event.target.value)}
    />
  );
}

/**
 * A numeric setting with an explicit save: the row (text left, input and button right), the saved
 * confirmation and the validation error next to the input. It never half-saves.
 *
 * @example <NumberSettingForm label="Idle threshold" help="..." saveLabel="Save" form={form} />
 */
export function NumberSettingForm(props: NumberSettingFormProps) {
  const inputId = useId();
  const errorId = `${inputId}-error`;
  return (
    <form onSubmit={props.form.submit} noValidate>
      <SettingRow title={props.label} description={props.help}>
        <NumberInput {...props} inputId={inputId} errorId={errorId} />
        <Button type="submit" size="sm" variant={props.saveVariant}>
          {props.saveLabel}
        </Button>
      </SettingRow>
      <SaveFeedback errorId={errorId} form={props.form} />
    </form>
  );
}
