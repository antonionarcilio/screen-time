import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import { ChevronSelect } from '@/ui/components/ChevronSelect';
import { FormField } from '@/ui/components/FormField';
import { SITE_SELECT_CLASS } from './site-select-class';

interface RuleCategoryFieldProps {
  categories: readonly Category[];
  /** Selected category id, or '' for uncategorized. */
  value: string;
  onChange: (categoryId: string) => void;
}

function CategoryOptions({ categories }: { categories: readonly Category[] }) {
  return (
    <>
      <option value="">{translate('categoryUncategorized')}</option>
      {categories.map((category) => (
        <option key={category.id} value={category.id}>
          {category.name}
        </option>
      ))}
    </>
  );
}

/** Picks the category of a monitored site; the empty option leaves it uncategorized. */
export function RuleCategoryField({ categories, value, onChange }: RuleCategoryFieldProps) {
  return (
    <FormField label={translate('monitoredSitesCategoryLabel')}>
      {(control) => (
        <ChevronSelect
          {...control}
          className={SITE_SELECT_CLASS}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          <CategoryOptions categories={categories} />
        </ChevronSelect>
      )}
    </FormField>
  );
}
