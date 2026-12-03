import { PlusIcon } from 'lucide-react';
import { translate } from '@/platform/translate';
import { Button } from '@/ui/components/ui/button';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { CategoryFormFields } from './CategoryFormFields';
import { useCategoryForm, type CategoryFormOptions } from './use-category-form';

/** Inline card to add a category without leaving the list: name, color and one button. */
export function NewCategoryCard(options: CategoryFormOptions) {
  const form = useCategoryForm(options);
  const cardClassName = 'bg-background flex flex-col gap-3.5 rounded-lg border p-5';
  return (
    <form onSubmit={form.submit} noValidate className={cardClassName}>
      <h2 className="text-sm font-semibold tracking-tight">
        {translate('categoriesNewCardTitle')}
      </h2>
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-end">
        <CategoryFormFields form={form} layout="inline" />
        <Button type="submit" className="text-[13px]">
          <PlusIcon aria-hidden="true" />
          {translate('categoriesAddButton')}
        </Button>
      </div>
      <FieldError id="category-form-error" message={form.errors.form} />
    </form>
  );
}
