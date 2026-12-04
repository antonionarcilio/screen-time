import { translate } from '@/platform/translate';
import type { LimitMode, LimitTarget } from '@/schemas/limit';
import { ChevronSelect } from '@/ui/components/ChevronSelect';
import { FormField, type FormFieldControlProps } from '@/ui/components/FormField';
import { Input } from '@/ui/components/ui/input';
import type { LimitFormCopy } from './limit-form-copy';
import type { useLimitForm } from './use-limit-form';

export type LimitFormState = ReturnType<typeof useLimitForm>;

export interface FieldStyle {
  className?: string;
  labelClassName?: string;
}

interface FieldProps {
  form: LimitFormState;
  copy: LimitFormCopy;
  style: FieldStyle;
}

interface MinutesFieldProps {
  label: string;
  placeholder: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  style: FieldStyle;
}

function MinutesInput(props: MinutesFieldProps & { control: FormFieldControlProps }) {
  return (
    <Input
      {...props.control}
      className="text-[13px] md:text-[13px]"
      placeholder={props.placeholder}
      value={props.value}
      onChange={(event) => props.onChange(event.target.value)}
    />
  );
}

function MinutesField(props: MinutesFieldProps) {
  return (
    <FormField label={props.label} error={props.error} {...props.style}>
      {(control) => <MinutesInput {...props} control={control} />}
    </FormField>
  );
}

export function AllowanceField({ form, copy, style }: FieldProps) {
  return (
    <MinutesField
      label={translate(copy.allowanceLabel)}
      placeholder={translate('limitsAllowancePlaceholder')}
      value={form.allowanceText}
      error={form.errors.allowance}
      onChange={form.setAllowanceText}
      style={style}
    />
  );
}

/** Blank is allowed: the limit then warns at the default share of its allowance. */
export function WarningField({ form, copy, style }: FieldProps) {
  return (
    <MinutesField
      label={translate(copy.warningLabel)}
      placeholder={translate('limitsWarningDefault')}
      value={form.warningText}
      error={form.errors.warning}
      onChange={form.setWarningText}
      style={style}
    />
  );
}

/** Minutes one "more minutes" Override grants; only a soft limit uses them. */
export function ExtraField({ form, style }: Pick<FieldProps, 'form' | 'style'>) {
  return (
    <MinutesField
      label={translate('limitsExtraLabel')}
      placeholder=""
      value={form.extraText}
      error={form.errors.extra}
      onChange={form.setExtraText}
      style={style}
    />
  );
}

export function ModeField(props: FieldProps & { hint?: string }) {
  const { form, copy } = props;
  return (
    <FormField label={translate(copy.modeLabel)} hint={props.hint} {...props.style}>
      {(control) => (
        <ChevronSelect
          {...control}
          className="text-[13px]"
          value={form.mode}
          onChange={(event) => form.setMode(event.target.value as LimitMode)}
        >
          <option value="soft">{translate(copy.softLabel)}</option>
          <option value="hard">{translate(copy.hardLabel)}</option>
        </ChevronSelect>
      )}
    </FormField>
  );
}

/** "Apply to": whether the limit is for one site or for a category. Fixed while editing. */
export function TargetKindField(props: Pick<FieldProps, 'form' | 'style'> & { locked: boolean }) {
  const { form } = props;
  return (
    <FormField label={translate('limitsApplyToLabel')} {...props.style}>
      {(control) => (
        <ChevronSelect
          {...control}
          className="text-[13px]"
          value={form.targetKind}
          disabled={props.locked}
          onChange={(event) => form.chooseTargetKind(event.target.value as LimitTarget['kind'])}
        >
          <option value="rule">{translate('limitsApplyToSite')}</option>
          <option value="category">{translate('limitsApplyToCategory')}</option>
        </ChevronSelect>
      )}
    </FormField>
  );
}
