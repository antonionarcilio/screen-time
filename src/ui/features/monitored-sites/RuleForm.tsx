import type { ReactNode } from 'react';
import { translate } from '@/platform/translate';
import { FormField, type FormFieldControlProps } from '@/ui/components/FormField';
import { Button } from '@/ui/components/ui/button';
import { DialogFooter } from '@/ui/components/ui/dialog';
import { Input } from '@/ui/components/ui/input';
import { Switch } from '@/ui/components/ui/switch';
import { DIALOG_INPUT_CLASS_NAME, PROTOTYPE_BUTTON_CLASS_NAME } from './field-classes';
import { RuleCategoryField } from './RuleCategoryField';
import { FieldError } from './RuleTextField';
import { useRuleForm, type RuleFormOptions } from './use-rule-form';

interface RuleFormProps extends RuleFormOptions {
  submitMessageName: string;
  /** Explains the monitoring switch; differs between adding and editing. */
  enabledHintMessageName: string;
  onCancel: () => void;
  /** Extra footer action placed before Cancel, such as removing the site. */
  extraAction?: ReactNode;
  /**
   * Shows the domain read-only. Changing a domain means removing the site and adding the new one:
   * the rule id, its limits and its history belong to the domain it was created with.
   */
  isHostnameLocked?: boolean;
}

type RuleFormState = ReturnType<typeof useRuleForm>;

interface TextField {
  key: 'hostnamePattern' | 'displayName';
  setter: 'setHostnamePattern' | 'setDisplayName';
  label: string;
  hint: string;
  placeholder: string;
  hideHintWhenLocked?: boolean;
}

const TEXT_FIELDS: readonly TextField[] = [
  {
    key: 'hostnamePattern',
    setter: 'setHostnamePattern',
    label: 'monitoredSitesHostnameLabel',
    hint: 'monitoredSitesHostnameHint',
    placeholder: 'monitoredSitesHostnamePlaceholder',
  },
  {
    key: 'displayName',
    setter: 'setDisplayName',
    label: 'monitoredSitesDisplayNameLabel',
    hint: 'monitoredSitesDisplayNameHint',
    // Editing an existing name needs no explanation: the prototype shows no help there.
    hideHintWhenLocked: true,
    placeholder: 'monitoredSitesDisplayNamePlaceholder',
  },
];

interface FieldInputProps {
  control: FormFieldControlProps;
  placeholder: string;
  value: string;
  readOnly: boolean;
  onChange: (value: string) => void;
}

function FieldInput({ control, placeholder, value, readOnly, onChange }: FieldInputProps) {
  return (
    <Input
      {...control}
      className={DIALOG_INPUT_CLASS_NAME}
      placeholder={placeholder}
      value={value}
      readOnly={readOnly}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

function fieldHint(field: TextField, isHostnameLocked: boolean): string | undefined {
  if (!isHostnameLocked) return translate(field.hint);
  if (field.key === 'hostnamePattern') return translate('monitoredSitesHostnameLockedHint');
  return field.hideHintWhenLocked ? undefined : translate(field.hint);
}

interface RuleTextFieldRowProps {
  field: TextField;
  form: RuleFormState;
  isHostnameLocked: boolean;
}

function RuleTextFieldRow({ field, form, isHostnameLocked }: RuleTextFieldRowProps) {
  const readOnly = isHostnameLocked && field.key === 'hostnamePattern';
  const hint = fieldHint(field, isHostnameLocked);
  return (
    <FormField label={translate(field.label)} hint={hint} error={form.errors[field.key]}>
      {(control) => (
        <FieldInput
          control={control}
          placeholder={translate(field.placeholder)}
          value={form[field.key]}
          readOnly={readOnly}
          onChange={form[field.setter]}
        />
      )}
    </FormField>
  );
}

function RuleTextFields(props: { form: RuleFormState; isHostnameLocked: boolean }) {
  return TEXT_FIELDS.map((field) => <RuleTextFieldRow key={field.key} field={field} {...props} />);
}

function EnabledSwitchRow({
  form,
  hintMessageName,
}: {
  form: RuleFormState;
  hintMessageName: string;
}) {
  const label = translate('monitoredSitesEnabledLabel');
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex flex-col gap-0.5">
        <span className="text-[13px] font-medium">{label}</span>
        <span className="text-muted-foreground text-[11px]">{translate(hintMessageName)}</span>
      </div>
      <Switch aria-label={label} checked={form.enabled} onCheckedChange={form.setEnabled} />
    </div>
  );
}

function RuleFormFooter(
  props: Pick<RuleFormProps, 'submitMessageName' | 'onCancel' | 'extraAction'>,
) {
  return (
    <DialogFooter>
      {props.extraAction}
      <Button
        type="button"
        variant="outline"
        className={PROTOTYPE_BUTTON_CLASS_NAME}
        onClick={props.onCancel}
      >
        {translate('monitoredSitesCancelButton')}
      </Button>
      <Button type="submit" className={PROTOTYPE_BUTTON_CLASS_NAME}>
        {translate(props.submitMessageName)}
      </Button>
    </DialogFooter>
  );
}

function RuleFormBody(props: {
  form: RuleFormState;
  categories: RuleFormOptions['categories'];
  hintMessageName: string;
  isHostnameLocked: boolean;
}) {
  const { form } = props;
  return (
    <div className="flex flex-col gap-4 px-6 py-4">
      <RuleTextFields form={form} isHostnameLocked={props.isHostnameLocked} />
      <RuleCategoryField
        categories={props.categories}
        value={form.categoryChoice}
        onChange={form.setCategoryChoice}
      />
      <EnabledSwitchRow form={form} hintMessageName={props.hintMessageName} />
      <FieldError id="rule-form-error" message={form.errors.form} />
    </div>
  );
}

/**
 * Body and footer of the add/edit dialog: one form for both paths, so both validate and report
 * errors the same way. Its `<form>` uses `display: contents` to sit between the dialog header and
 * the dialog's own grid.
 */
export function RuleForm(props: RuleFormProps) {
  const { submitMessageName, enabledHintMessageName, onCancel, extraAction, ...rest } = props;
  const { isHostnameLocked = false, ...options } = rest;
  const form = useRuleForm(options);
  return (
    <form onSubmit={form.submit} noValidate className="contents">
      <RuleFormBody
        form={form}
        categories={options.categories}
        hintMessageName={enabledHintMessageName}
        isHostnameLocked={isHostnameLocked}
      />
      <RuleFormFooter
        submitMessageName={submitMessageName}
        onCancel={onCancel}
        extraAction={extraAction}
      />
    </form>
  );
}
