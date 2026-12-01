import { useId } from 'react';
import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import { Label } from '@/ui/components/ui/label';

interface RuleCategoryFieldProps {
  categories: readonly Category[];
  /** Selected category id, or '' for uncategorized. */
  value: string;
  onChange: (categoryId: string) => void;
}

// A native select: accessible out of the box and enough for a short list; styled like the inputs.
const SELECT_CLASS_NAME =
  'border-input dark:bg-input/30 h-9 min-w-40 rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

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
  const selectId = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={selectId}>{translate('monitoredSitesCategoryLabel')}</Label>
      <select
        id={selectId}
        className={SELECT_CLASS_NAME}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <CategoryOptions categories={categories} />
      </select>
    </div>
  );
}
