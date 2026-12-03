import { PlusIcon } from 'lucide-react';
import { translate } from '@/platform/translate';
import { Button } from '@/ui/components/ui/button';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { LimitFormFields } from './LimitFormFields';
import { useLimitForm, type LimitFormOptions } from './use-limit-form';

type LimitFormState = ReturnType<typeof useLimitForm>;

function NewLimitRow({ form, ...options }: { form: LimitFormState } & LimitFormOptions) {
  return (
    <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-end">
      <LimitFormFields
        form={form}
        rules={options.rules}
        categories={options.categories}
        layout="inline"
        targetLocked={false}
      />
      <Button type="submit" className="text-[13px]">
        <PlusIcon aria-hidden="true" />
        {translate('limitsAddButton')}
      </Button>
    </div>
  );
}

/** Inline card to add a limit without leaving the list: the four inputs and one button. */
export function NewLimitCard(options: LimitFormOptions) {
  const form = useLimitForm(options);
  return (
    <form
      onSubmit={form.submit}
      noValidate
      className="bg-background flex flex-col gap-3.5 rounded-lg border p-5"
    >
      <h2 className="text-sm font-semibold tracking-tight">{translate('limitsNewCardTitle')}</h2>
      <NewLimitRow form={form} {...options} />
      <p className="text-muted-foreground text-xs">{translate('limitsNewCardHint')}</p>
      <FieldError id="limit-form-error" message={form.errors.form} />
    </form>
  );
}
