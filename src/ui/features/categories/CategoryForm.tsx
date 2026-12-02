import { useId } from 'react';
import { translate } from '@/platform/translate';
import { Button } from '@/ui/components/ui/button';
import { Input } from '@/ui/components/ui/input';
import { Label } from '@/ui/components/ui/label';
import { FieldError, RuleTextField } from '@/ui/features/monitored-sites/RuleTextField';
import { useCategoryForm, type CategoryFormOptions } from './use-category-form';

interface CategoryFormProps extends CategoryFormOptions {
  submitMessageName: string;
  onCancel?: () => void;
}

type CategoryFormState = ReturnType<typeof useCategoryForm>;

function ColorField({ form }: { form: CategoryFormState }) {
  const inputId = useId();
  const errorId = `${inputId}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={inputId}>{translate('categoriesColorLabel')}</Label>
      <Input
        id={inputId}
        type="color"
        value={form.color}
        className="w-16 p-1"
        aria-invalid={form.errors.color !== undefined}
        aria-describedby={form.errors.color ? errorId : undefined}
        onChange={(event) => form.setColor(event.target.value)}
      />
      <FieldError id={errorId} message={form.errors.color} />
    </div>
  );
}

function CategoryFormButtons(props: { submitMessageName: string; onCancel?: () => void }) {
  return (
    <div className="flex gap-2">
      <Button type="submit">{translate(props.submitMessageName)}</Button>
      {props.onCancel && (
        <Button type="button" variant="outline" onClick={props.onCancel}>
          {translate('categoriesCancelButton')}
        </Button>
      )}
    </div>
  );
}

// The name field has a fixed width instead of stretching: stretched, it pushed the colour input to
// the far right edge, where Chrome's native colour popup (it opens at the input and extends right
// and down) ran off the screen and was cut. Next to the name there is room for it.
function NameAndColorRow({ form }: { form: CategoryFormState }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <div className="w-full sm:w-72">
        <RuleTextField
          label={translate('categoriesNameLabel')}
          placeholder={translate('categoriesNamePlaceholder')}
          value={form.name}
          errorMessage={form.errors.name}
          onChange={form.setName}
        />
      </div>
      <ColorField form={form} />
    </div>
  );
}

/** One form for adding and editing a category, so both paths validate and report errors alike. */
export function CategoryForm({ submitMessageName, onCancel, ...options }: CategoryFormProps) {
  const form = useCategoryForm(options);
  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-3">
      <NameAndColorRow form={form} />
      <FieldError id="category-form-error" message={form.errors.form} />
      <CategoryFormButtons submitMessageName={submitMessageName} onCancel={onCancel} />
    </form>
  );
}
