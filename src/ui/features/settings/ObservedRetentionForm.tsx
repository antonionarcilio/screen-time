import { useId } from 'react';
import { translate } from '@/platform/translate';
import { DEFAULT_OBSERVED_RETENTION_DAYS, type Settings } from '@/schemas/settings';
import { Button } from '@/ui/components/ui/button';
import { Input } from '@/ui/components/ui/input';
import { Label } from '@/ui/components/ui/label';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { useObservedRetentionForm } from './use-observed-retention-form';

type ObservedRetentionFormState = ReturnType<typeof useObservedRetentionForm>;

function ObservedRetentionHelp() {
  return (
    <p className="text-muted-foreground text-sm">
      {translate('settingsObservedRetentionHelp', [String(DEFAULT_OBSERVED_RETENTION_DAYS)])}
    </p>
  );
}

function ObservedRetentionField({ form }: { form: ObservedRetentionFormState }) {
  const inputId = useId();
  const errorId = `${inputId}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={inputId}>{translate('settingsObservedRetentionLabel')}</Label>
      <Input
        id={inputId}
        inputMode="numeric"
        value={form.typed}
        aria-invalid={form.errorMessage !== undefined}
        aria-describedby={form.errorMessage ? errorId : undefined}
        onChange={(event) => form.setTyped(event.target.value)}
      />
      <ObservedRetentionHelp />
      <FieldError id={errorId} message={form.errorMessage} />
    </div>
  );
}

/** The retention field of observed data: validates on save and never half-saves. */
export function ObservedRetentionForm({ settings }: { settings: Settings }) {
  const form = useObservedRetentionForm(settings);
  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-3">
      <ObservedRetentionField form={form} />
      <div className="flex items-center gap-3">
        <Button type="submit" variant="outline">
          {translate('settingsObservedRetentionSaveButton')}
        </Button>
        {form.outcome.kind === 'saved' && (
          <p role="status" className="text-muted-foreground text-sm">
            {translate('settingsSaved')}
          </p>
        )}
      </div>
    </form>
  );
}
