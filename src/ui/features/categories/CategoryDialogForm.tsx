import type { ReactNode } from 'react';
import { translate } from '@/platform/translate';
import { Button } from '@/ui/components/ui/button';
import { DialogClose, DialogFooter } from '@/ui/components/ui/dialog';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { CategoryFormFields } from './CategoryFormFields';
import { useCategoryForm, type CategoryFormOptions } from './use-category-form';

interface CategoryDialogFormProps extends CategoryFormOptions {
  submitMessageName: string;
  /** Help under the name input (create only). */
  nameHint?: string;
  /** Extra content under the color, such as a notice. */
  children?: ReactNode;
}

function DialogButtons({ submitMessageName }: { submitMessageName: string }) {
  return (
    <DialogFooter>
      <DialogClose asChild>
        <Button type="button" variant="outline">
          {translate('categoriesCancelButton')}
        </Button>
      </DialogClose>
      <Button type="submit">{translate(submitMessageName)}</Button>
    </DialogFooter>
  );
}

/** Body and footer shared by the new and edit dialogs, so both validate and report alike. */
export function CategoryDialogForm(props: CategoryDialogFormProps) {
  const { submitMessageName, nameHint, children, ...options } = props;
  const form = useCategoryForm(options);
  return (
    <form onSubmit={form.submit} noValidate className="contents">
      <div className="flex flex-col gap-4 px-6 py-4">
        <CategoryFormFields form={form} layout="dialog" nameHint={nameHint} />
        {children}
        <FieldError id="category-form-error" message={form.errors.form} />
      </div>
      <DialogButtons submitMessageName={submitMessageName} />
    </form>
  );
}
