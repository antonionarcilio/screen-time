import { translate } from '@/platform/translate';
import type { LimitMode } from '@/schemas/limit';
import { FormField, type FormFieldControlProps } from '@/ui/components/FormField';
import { Input } from '@/ui/components/ui/input';
import { NativeSelect } from '@/ui/components/ui/native-select';
import { LimitTargetField } from './LimitTargetField';
import type { LimitFormOptions, useLimitForm } from './use-limit-form';

type LimitFormState = ReturnType<typeof useLimitForm>;

export interface LimitFormFieldsProps extends Pick<LimitFormOptions, 'rules' | 'categories'> {
  form: LimitFormState;
  /** "inline" is the compact row of the card; "dialog" stacks the fields with the mode hint. */
  layout: 'inline' | 'dialog';
  /** Editing keeps the target, so its select is disabled. */
  targetLocked: boolean;
}

interface FieldStyle {
  className?: string;
  labelClassName?: string;
}

// The inline card is compact and muted; the dialogs use roomier, stronger labels.
const INLINE_LABEL = 'text-muted-foreground font-normal';
const DIALOG_LABEL = 'font-medium';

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

function ModeField(props: { form: LimitFormState; hint?: string; style: FieldStyle }) {
  const { form } = props;
  return (
    <FormField label={translate('limitsModeLabel')} hint={props.hint} {...props.style}>
      {(control) => (
        <NativeSelect
          {...control}
          className="w-full text-[13px]"
          value={form.mode}
          onChange={(event) => form.setMode(event.target.value as LimitMode)}
        >
          <option value="soft">{translate('limitsModeSoft')}</option>
          <option value="hard">{translate('limitsModeHard')}</option>
        </NativeSelect>
      )}
    </FormField>
  );
}

function AllowanceField({ form, style }: { form: LimitFormState; style: FieldStyle }) {
  return (
    <MinutesField
      label={translate('limitsAllowanceLabel')}
      placeholder={translate('limitsAllowancePlaceholder')}
      value={form.allowanceText}
      error={form.errors.allowance}
      onChange={form.setAllowanceText}
      style={style}
    />
  );
}

function ExtraField({ form, style }: { form: LimitFormState; style: FieldStyle }) {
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

function TargetChoice(props: LimitFormFieldsProps & { style: FieldStyle }) {
  const { form } = props;
  return (
    <LimitTargetField
      rules={props.rules}
      categories={props.categories}
      value={form.targetChoice}
      errorMessage={form.errors.target}
      locked={props.targetLocked}
      onChange={form.setTargetChoice}
      {...props.style}
    />
  );
}

function InlineFields(props: LimitFormFieldsProps) {
  const label = INLINE_LABEL;
  const fieldStyle = (width: string) => ({ className: width, labelClassName: label });
  return (
    <>
      <TargetChoice {...props} style={fieldStyle('w-full sm:w-[260px]')} />
      <AllowanceField form={props.form} style={fieldStyle('w-full sm:w-[140px]')} />
      <ModeField form={props.form} style={fieldStyle('w-full sm:w-[150px]')} />
      <ExtraField form={props.form} style={fieldStyle('w-full sm:w-[150px]')} />
    </>
  );
}

function DialogFields(props: LimitFormFieldsProps) {
  const label = { labelClassName: DIALOG_LABEL };
  const half = { ...label, className: 'flex-1' };
  return (
    <>
      <TargetChoice {...props} style={label} />
      <div className="flex gap-3">
        <AllowanceField form={props.form} style={half} />
        <ExtraField form={props.form} style={half} />
      </div>
      <ModeField form={props.form} hint={translate('limitsModeHint')} style={label} />
    </>
  );
}

/** The four inputs of a limit (target, allowance, mode, extra minutes) in the card or dialog look. */
export function LimitFormFields(props: LimitFormFieldsProps) {
  if (props.layout === 'inline') return <InlineFields {...props} />;
  return <DialogFields {...props} />;
}
