import { useId } from 'react';
import { translate } from '@/platform/translate';
import { Button } from '@/ui/components/ui/button';
import { Label } from '@/ui/components/ui/label';
import { NativeSelect } from '@/ui/components/ui/native-select';
import { FieldError, RuleTextField } from '@/ui/features/monitored-sites/RuleTextField';
import type { LimitMode } from '@/schemas/limit';
import { LimitTargetField } from './LimitTargetField';
import { useLimitForm, type LimitFormOptions } from './use-limit-form';

interface LimitFormProps extends LimitFormOptions {
  submitMessageName: string;
  onCancel?: () => void;
}

type LimitFormState = ReturnType<typeof useLimitForm>;

function ModeField({ form }: { form: LimitFormState }) {
  const selectId = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={selectId}>{translate('limitsModeLabel')}</Label>
      <NativeSelect
        id={selectId}
        value={form.mode}
        onChange={(event) => form.setMode(event.target.value as LimitMode)}
      >
        <option value="soft">{translate('limitsModeSoft')}</option>
        <option value="hard">{translate('limitsModeHard')}</option>
      </NativeSelect>
    </div>
  );
}

function AllowanceFields({ form }: { form: LimitFormState }) {
  return (
    <>
      <RuleTextField
        label={translate('limitsAllowanceLabel')}
        placeholder={translate('limitsAllowancePlaceholder')}
        value={form.allowanceText}
        errorMessage={form.errors.allowance}
        onChange={form.setAllowanceText}
      />
      <ModeField form={form} />
    </>
  );
}

function MinutesFields({ form }: { form: LimitFormState }) {
  return (
    <>
      <AllowanceFields form={form} />
      <RuleTextField
        label={translate('limitsExtraLabel')}
        placeholder=""
        value={form.extraText}
        errorMessage={form.errors.extra}
        onChange={form.setExtraText}
      />
    </>
  );
}

function LimitFormButtons(props: { submitMessageName: string; onCancel?: () => void }) {
  return (
    <div className="flex gap-2">
      <Button type="submit">{translate(props.submitMessageName)}</Button>
      {props.onCancel && (
        <Button type="button" variant="outline" onClick={props.onCancel}>
          {translate('limitsCancelButton')}
        </Button>
      )}
    </div>
  );
}

/** One form for adding and editing a limit, so both paths validate and report errors alike. */
export function LimitForm({ submitMessageName, onCancel, ...options }: LimitFormProps) {
  const form = useLimitForm(options);
  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <LimitTargetField
          rules={options.rules}
          categories={options.categories}
          value={form.targetChoice}
          errorMessage={form.errors.target}
          locked={options.initialLimit !== undefined}
          onChange={form.setTargetChoice}
        />
        <MinutesFields form={form} />
      </div>
      <FieldError id="limit-form-error" message={form.errors.form} />
      <LimitFormButtons submitMessageName={submitMessageName} onCancel={onCancel} />
    </form>
  );
}
