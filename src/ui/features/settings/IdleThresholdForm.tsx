import { useId } from 'react';
import { translate } from '@/platform/translate';
import {
  DEFAULT_IDLE_THRESHOLD_SECONDS,
  MINIMUM_IDLE_THRESHOLD_SECONDS,
  type Settings,
} from '@/schemas/settings';
import { Button } from '@/ui/components/ui/button';
import { Input } from '@/ui/components/ui/input';
import { Label } from '@/ui/components/ui/label';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { useIdleThresholdForm } from './use-idle-threshold-form';

type IdleThresholdFormState = ReturnType<typeof useIdleThresholdForm>;

function IdleThresholdHelp() {
  return (
    <p className="text-muted-foreground text-sm">
      {translate('settingsIdleThresholdHelp', [
        String(MINIMUM_IDLE_THRESHOLD_SECONDS),
        String(DEFAULT_IDLE_THRESHOLD_SECONDS),
      ])}{' '}
      {translate('settingsPassiveWatchingLimitation')}
    </p>
  );
}

function IdleThresholdField({ form }: { form: IdleThresholdFormState }) {
  const inputId = useId();
  const errorId = `${inputId}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={inputId}>{translate('settingsIdleThresholdLabel')}</Label>
      <Input
        id={inputId}
        inputMode="numeric"
        value={form.typed}
        aria-invalid={form.errorMessage !== undefined}
        aria-describedby={form.errorMessage ? errorId : undefined}
        onChange={(event) => form.setTyped(event.target.value)}
      />
      <IdleThresholdHelp />
      <FieldError id={errorId} message={form.errorMessage} />
    </div>
  );
}

/** The idle threshold field: validates on save, shows the error next to the input, never half-saves. */
export function IdleThresholdForm({ settings }: { settings: Settings }) {
  const form = useIdleThresholdForm(settings);
  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-3">
      <IdleThresholdField form={form} />
      <div className="flex items-center gap-3">
        <Button type="submit">{translate('settingsSaveButton')}</Button>
        {form.outcome.kind === 'saved' && (
          <p role="status" className="text-muted-foreground text-sm">
            {translate('settingsSaved')}
          </p>
        )}
      </div>
    </form>
  );
}
