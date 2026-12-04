import { SearchIcon } from 'lucide-react';
import {
  ALL_CATEGORIES,
  UNCATEGORIZED,
  type SiteFilter,
} from '@/core/monitoring-rules/site-filter';
import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import { ChevronSelect } from '@/ui/components/ChevronSelect';
import { Input } from '@/ui/components/ui/input';
import { cn } from '@/ui/lib/utils';
import { SITE_SELECT_CLASS } from './site-select-class';

interface SitesToolbarProps {
  filter: SiteFilter;
  categories: readonly Category[];
  onChange: (filter: SiteFilter) => void;
}

function SearchBox({ filter, onChange }: Pick<SitesToolbarProps, 'filter' | 'onChange'>) {
  return (
    <div className="relative w-[280px] shrink-0">
      <SearchIcon
        aria-hidden="true"
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2"
      />
      <Input
        type="search"
        aria-label={translate('monitoredSitesSearchLabel')}
        placeholder={translate('monitoredSitesSearchPlaceholder')}
        className="h-8 rounded-[8px] pr-3 pl-[34px] text-[13px] shadow-none md:text-[13px]"
        value={filter.query}
        onChange={(event) => onChange({ ...filter, query: event.target.value })}
      />
    </div>
  );
}

function categoryOption(value: string, name: string) {
  return (
    <option key={value} value={value}>
      {translate('monitoredSitesCategoryFilterOption', [name])}
    </option>
  );
}

function CategoryFilter({ filter, categories, onChange }: SitesToolbarProps) {
  return (
    <ChevronSelect
      aria-label={translate('monitoredSitesCategoryFilterLabel')}
      wrapperClassName="w-[209px] shrink-0"
      className={cn(SITE_SELECT_CLASS, 'h-8')}
      value={filter.category}
      onChange={(event) => onChange({ ...filter, category: event.target.value })}
    >
      {categoryOption(ALL_CATEGORIES, translate('monitoredSitesCategoryFilterAll'))}
      {categoryOption(UNCATEGORIZED, translate('categoryUncategorized'))}
      {categories.map((category) => categoryOption(category.id, category.name))}
    </ChevronSelect>
  );
}

/**
 * The search box and the category filter above the sites table.
 *
 * @example <SitesToolbar filter={filter} categories={categories} onChange={setFilter} />
 */
export function SitesToolbar(props: SitesToolbarProps) {
  return (
    <div className="flex items-center gap-2.5">
      <SearchBox filter={props.filter} onChange={props.onChange} />
      <CategoryFilter {...props} />
    </div>
  );
}
