import { useState } from 'react';
import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import { removeCategory, updateCategory } from '@/storage/category-repository';
import { Button } from '@/ui/components/ui/button';
import { RemoveTargetButton } from '@/ui/features/limits/RemoveTargetButton';
import { CategoryForm } from './CategoryForm';

interface CategoryRowProps {
  category: Category;
  categories: readonly Category[];
}

/** One category: shows it with its controls, or swaps in the edit form. */
export function CategoryRow({ category, categories }: CategoryRowProps) {
  const [editing, setEditing] = useState(false);
  return (
    <li className="py-3">
      {editing ? (
        <EditCategoryForm
          category={category}
          categories={categories}
          onDone={() => setEditing(false)}
        />
      ) : (
        <CategorySummary category={category} onEdit={() => setEditing(true)} />
      )}
    </li>
  );
}

function EditCategoryForm(props: CategoryRowProps & { onDone: () => void }) {
  const { category, categories, onDone } = props;
  const save = async (draft: Parameters<typeof updateCategory>[1]) => {
    await updateCategory(category.id, draft);
    onDone();
  };
  return (
    <CategoryForm
      categories={categories}
      initialValues={category}
      ignoredCategoryId={category.id}
      submitMessageName="categoriesSaveButton"
      onSubmit={save}
      onCancel={onDone}
    />
  );
}

function CategorySummary({ category, onEdit }: { category: Category; onEdit: () => void }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="size-4 shrink-0 rounded-full border"
        style={{ backgroundColor: category.color }}
      />
      <p className="flex-1 font-medium">{category.name}</p>
      <CategoryActions category={category} onEdit={onEdit} />
    </div>
  );
}

function CategoryActions({ category, onEdit }: { category: Category; onEdit: () => void }) {
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        aria-label={translate('categoriesEditAction', [category.name])}
        onClick={onEdit}
      >
        {translate('categoriesEditButton')}
      </Button>
      <RemoveCategoryButton category={category} />
    </>
  );
}

function RemoveCategoryButton({ category }: { category: Category }) {
  return (
    <RemoveTargetButton
      target={{ kind: 'category', id: category.id }}
      targetName={category.name}
      buttonLabelMessageName="categoriesRemoveButton"
      ariaLabel={translate('categoriesRemoveAction', [category.name])}
      onRemove={() => void removeCategory(category.id)}
    />
  );
}
