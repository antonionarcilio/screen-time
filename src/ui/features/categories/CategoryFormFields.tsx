import { translate } from '@/platform/translate';
import { DIALOG_CATEGORY_COLORS, INLINE_CATEGORY_COLORS } from './category-palette';
import { CategoryColorField } from './CategoryColorField';
import { CategoryNameField } from './CategoryNameField';
import type { useCategoryForm } from './use-category-form';

export type CategoryFormState = ReturnType<typeof useCategoryForm>;

// The inline card is compact and muted; the dialogs use roomier, stronger labels.
const LAYOUTS = {
  inline: {
    colors: INLINE_CATEGORY_COLORS,
    framed: true,
    label: 'text-muted-foreground font-normal',
  },
  dialog: { colors: DIALOG_CATEGORY_COLORS, framed: false, label: 'font-medium' },
} as const;

interface CategoryFormFieldsProps {
  form: CategoryFormState;
  layout: keyof typeof LAYOUTS;
  /** Help under the name input (create dialog only). */
  nameHint?: string;
}

function NameInput({ form, layout, nameHint }: CategoryFormFieldsProps) {
  return (
    <CategoryNameField
      label={translate('categoriesNameLabel')}
      placeholder={translate('categoriesNamePlaceholder')}
      value={form.name}
      hint={nameHint}
      errorMessage={form.errors.name}
      labelClassName={LAYOUTS[layout].label}
      onChange={form.setName}
    />
  );
}

function ColorInput({ form, layout }: CategoryFormFieldsProps) {
  const look = LAYOUTS[layout];
  return (
    <CategoryColorField
      colors={look.colors}
      framed={look.framed}
      value={form.color}
      errorMessage={form.errors.color}
      labelClassName={look.label}
      onChange={form.setColor}
    />
  );
}

/** Name and color inputs of a category, in the look of the inline card or of a dialog. */
export function CategoryFormFields(props: CategoryFormFieldsProps) {
  return (
    <>
      <NameInput {...props} />
      <ColorInput {...props} />
    </>
  );
}
