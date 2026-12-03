import type { ReactNode } from 'react';
import { translate } from '@/platform/translate';
import { FormField, type FormFieldControlProps } from '@/ui/components/FormField';
import { Button } from '@/ui/components/ui/button';
import { DialogFooter } from '@/ui/components/ui/dialog';
import { Input } from '@/ui/components/ui/input';
import { Switch } from '@/ui/components/ui/switch';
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
}

type RuleFormState = ReturnType<typeof useRuleForm>;

const TEXT_FIELDS = [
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
    placeholder: 'monitoredSitesDisplayNamePlaceholder',
  },
] as const;

interface FieldInputProps {
  control: FormFieldControlProps;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}

function FieldInput({ control, placeholder, value, onChange }: FieldInputProps) {
  return (
    <Input
      {...control}
      className="text-[13px] md:text-[13px]"
      placeholder={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

function RuleTextFields({ form }: { form: RuleFormState }) {
  return TEXT_FIELDS.map((field) => (
    <FormField
      key={field.key}
      label={translate(field.label)}
      hint={translate(field.hint)}
      error={form.errors[field.key]}
    >
      {(control) => (
        <FieldInput
          control={control}
          placeholder={translate(field.placeholder)}
          value={form[field.key]}
          onChange={form[field.setter]}
        />
      )}
    </FormField>
  ));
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
      <Button type="button" variant="outline" onClick={props.onCancel}>
        {translate('monitoredSitesCancelButton')}
      </Button>
      <Button type="submit">{translate(props.submitMessageName)}</Button>
    </DialogFooter>
  );
}

function RuleFormBody(props: {
  form: RuleFormState;
  categories: RuleFormOptions['categories'];
  hintMessageName: string;
}) {
  const { form } = props;
  return (
    <div className="flex flex-col gap-4 px-6 py-4">
      <RuleTextFields form={form} />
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
  const { submitMessageName, enabledHintMessageName, onCancel, extraAction, ...options } = props;
  const form = useRuleForm(options);
  return (
    <form onSubmit={form.submit} noValidate className="contents">
      <RuleFormBody
        form={form}
        categories={options.categories}
        hintMessageName={enabledHintMessageName}
      />
      <RuleFormFooter
        submitMessageName={submitMessageName}
        onCancel={onCancel}
        extraAction={extraAction}
      />
    </form>
  );
}
