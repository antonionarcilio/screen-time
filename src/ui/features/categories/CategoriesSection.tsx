import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import { addCategory } from '@/storage/category-repository';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/ui/components/ui/card';
import { useCategories, type CategoriesState } from '@/ui/hooks/use-categories';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { CategoryForm } from './CategoryForm';
import { CategoryRow } from './CategoryRow';

// Indigo, the same hue as the first chart color, so a new category looks deliberate by default.
const NEW_CATEGORY_VALUES = { name: '', color: '#4f46e5' };

function CategoryList({ categories }: { categories: Category[] }) {
  if (categories.length === 0) {
    return <p className="text-muted-foreground text-sm">{translate('categoriesEmpty')}</p>;
  }
  return (
    <ul className="divide-y">
      {categories.map((category) => (
        <CategoryRow key={category.id} category={category} categories={categories} />
      ))}
    </ul>
  );
}

function SectionBody({ state }: { state: CategoriesState }) {
  if (state.status === 'loading') return <p>{translate('categoriesLoading')}</p>;
  if (state.status === 'failed')
    return (
      <FieldError id="load-error" message={translate('categoriesLoadFailed', [state.detail])} />
    );
  return (
    <>
      <CategoryForm
        categories={state.categories}
        initialValues={NEW_CATEGORY_VALUES}
        submitMessageName="categoriesAddButton"
        onSubmit={async (draft) => void (await addCategory(draft))}
      />
      <CategoryList categories={state.categories} />
    </>
  );
}

/** Options page section where the user creates, renames, recolors and deletes categories. */
export function CategoriesSection() {
  const state = useCategories();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{translate('categoriesTitle')}</CardTitle>
        <CardDescription>{translate('categoriesDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <SectionBody state={state} />
      </CardContent>
    </Card>
  );
}
