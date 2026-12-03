import { useState } from 'react';
import { TagIcon } from 'lucide-react';
import { countSitesPerCategory } from '@/core/monitoring-rules/category-site-count';
import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import { addCategory } from '@/storage/category-repository';
import { EmptyState } from '@/ui/components/EmptyState';
import { Button } from '@/ui/components/ui/button';
import { useCategories, type CategoriesState } from '@/ui/hooks/use-categories';
import { useMonitoringRules } from '@/ui/hooks/use-monitoring-rules';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { DEFAULT_CATEGORY_COLOR } from './category-palette';
import { NewCategoryDialog } from './CategoryDialogs';
import { CategoryRow } from './CategoryRow';
import { NewCategoryCard } from './NewCategoryCard';

const NEW_CATEGORY_VALUES = { name: '', color: DEFAULT_CATEGORY_COLOR };

function EmptyCategories({ categories }: { categories: Category[] }) {
  const [creating, setCreating] = useState(false);
  return (
    <EmptyState
      icon={TagIcon}
      dashed
      title={translate('categoriesEmpty')}
      description={translate('categoriesEmptyDescription')}
    >
      <Button className="text-[13px]" onClick={() => setCreating(true)}>
        {translate('categoriesCreateButton')}
      </Button>
      <NewCategoryDialog open={creating} onOpenChange={setCreating} categories={categories} />
    </EmptyState>
  );
}

function CategoryList({ categories }: { categories: Category[] }) {
  const rules = useMonitoringRules();
  const siteCounts = rules.status === 'ready' ? countSitesPerCategory(rules.rules) : undefined;
  if (categories.length === 0) return <EmptyCategories categories={categories} />;
  return (
    <ul className="bg-background overflow-hidden rounded-lg border">
      {categories.map((category) => (
        <CategoryRow
          key={category.id}
          category={category}
          categories={categories}
          siteCount={siteCounts && (siteCounts.get(category.id) ?? 0)}
        />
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
      <NewCategoryCard
        categories={state.categories}
        initialValues={NEW_CATEGORY_VALUES}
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
    <div className="flex flex-col gap-5">
      <SectionBody state={state} />
    </div>
  );
}
