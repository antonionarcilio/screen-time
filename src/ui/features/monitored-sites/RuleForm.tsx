import { translate } from '@/platform/translate';
import { Button } from '@/ui/components/ui/button';
import { RuleCategoryField } from './RuleCategoryField';
import { FieldError, RuleTextField } from './RuleTextField';
import { useRuleForm, type RuleFormOptions } from './use-rule-form';

interface RuleFormProps extends RuleFormOptions {
  submitMessageName: string;
  onCancel?: () => void;
}

type RuleFormState = ReturnType<typeof useRuleForm>;

function RuleFormFields({
  form,
  categories,
}: {
  form: RuleFormState;
  categories: RuleFormOptions['categories'];
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <RuleTextFields form={form} />
      <RuleCategoryField
        categories={categories}
        value={form.categoryChoice}
        onChange={form.setCategoryChoice}
      />
    </div>
  );
}

function RuleTextFields({ form }: { form: RuleFormState }) {
  return (
    <>
      <RuleTextField
        label={translate('monitoredSitesHostnameLabel')}
        placeholder={translate('monitoredSitesHostnamePlaceholder')}
        value={form.hostnamePattern}
        errorMessage={form.errors.hostnamePattern}
        onChange={form.setHostnamePattern}
      />
      <RuleTextField
        label={translate('monitoredSitesDisplayNameLabel')}
        placeholder={translate('monitoredSitesDisplayNamePlaceholder')}
        value={form.displayName}
        errorMessage={form.errors.displayName}
        onChange={form.setDisplayName}
      />
    </>
  );
}

/** One form for adding and editing a rule, so both paths validate and report errors the same way. */
export function RuleForm({ submitMessageName, onCancel, ...options }: RuleFormProps) {
  const form = useRuleForm(options);
  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-3">
      <RuleFormFields form={form} categories={options.categories} />
      <FieldError id="rule-form-error" message={form.errors.form} />
      <RuleFormButtons submitMessageName={submitMessageName} onCancel={onCancel} />
    </form>
  );
}
function RuleFormButtons(props: { submitMessageName: string; onCancel?: () => void }) {
  return (
    <div className="flex gap-2">
      <Button type="submit">{translate(props.submitMessageName)}</Button>
      {props.onCancel && (
        <Button type="button" variant="outline" onClick={props.onCancel}>
          {translate('monitoredSitesCancelButton')}
        </Button>
      )}
    </div>
  );
}
