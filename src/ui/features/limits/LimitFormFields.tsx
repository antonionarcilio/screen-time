import { translate } from '@/platform/translate';
import {
  AllowanceField,
  ExtraField,
  ModeField,
  TargetKindField,
  WarningField,
  type FieldStyle,
  type LimitFormState,
} from './LimitFieldParts';
import { DIALOG_COPY, INLINE_COPY } from './limit-form-copy';
import { LimitTargetField } from './LimitTargetField';
import type { LimitFormOptions } from './use-limit-form';

export interface LimitFormFieldsProps extends Pick<LimitFormOptions, 'rules' | 'categories'> {
  form: LimitFormState;
  /** "inline" is the compact row of the card; "dialog" stacks the fields with the mode hint. */
  layout: 'inline' | 'dialog';
  /** Editing keeps the target, so its select is disabled. */
  targetLocked: boolean;
}

// The inline card is compact and muted; the dialogs use roomier, stronger labels.
const INLINE_LABEL = 'text-muted-foreground font-normal';
const DIALOG_LABEL = 'font-medium';

function TargetChoice(props: LimitFormFieldsProps & { style: FieldStyle }) {
  const { form } = props;
  return (
    <LimitTargetField
      rules={props.rules}
      categories={props.categories}
      kind={props.layout === 'dialog' ? form.targetKind : undefined}
      value={form.targetChoice}
      errorMessage={form.errors.target}
      locked={props.targetLocked}
      onChange={form.setTargetChoice}
      {...props.style}
    />
  );
}

function InlineFields(props: LimitFormFieldsProps) {
  const { form } = props;
  const fieldStyle = (width: string) => ({ className: width, labelClassName: INLINE_LABEL });
  const copy = INLINE_COPY;
  return (
    <>
      <TargetChoice {...props} style={fieldStyle('w-full sm:w-[260px]')} />
      <AllowanceField form={form} copy={copy} style={fieldStyle('w-full sm:w-[140px]')} />
      <ModeField form={form} copy={copy} style={fieldStyle('w-full sm:w-[150px]')} />
      <WarningField form={form} copy={copy} style={fieldStyle('w-full sm:w-[150px]')} />
    </>
  );
}

// The prototype's dialogs have no extra-minutes field, so creating a limit keeps the default and
// only editing a soft limit (the target is locked then) offers to change it.
function DialogFields(props: LimitFormFieldsProps) {
  const { form } = props;
  const label = { labelClassName: DIALOG_LABEL };
  const half = { ...label, className: 'flex-1' };
  return (
    <>
      <TargetKindField form={form} style={label} locked={props.targetLocked} />
      <TargetChoice {...props} style={label} />
      <div className="flex gap-3">
        <AllowanceField form={form} copy={DIALOG_COPY} style={half} />
        <WarningField form={form} copy={DIALOG_COPY} style={half} />
      </div>
      <ModeField form={form} copy={DIALOG_COPY} hint={translate('limitsModeHint')} style={label} />
      {props.targetLocked && form.mode === 'soft' && <ExtraField form={form} style={label} />}
    </>
  );
}

/** The inputs of a limit (target, allowance, warning minutes, mode) in the card or dialog look. */
export function LimitFormFields(props: LimitFormFieldsProps) {
  if (props.layout === 'inline') return <InlineFields {...props} />;
  return <DialogFields {...props} />;
}
