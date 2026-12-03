import { useId, type ReactNode } from 'react';
import {
  hasActiveFilters,
  NO_REPORT_FILTERS,
  toggleWeekday,
  withCategoryId,
  withSiteKey,
  type ReportFilters,
} from '@/core/reporting/report-filters';
import type { SiteOption } from '@/core/reporting/range-report';
import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import { Button } from '@/ui/components/ui/button';
import { Label } from '@/ui/components/ui/label';
import { NativeSelect } from '@/ui/components/ui/native-select';
import { ChoiceButton } from './ChoiceButton';
import { weekdayLabel } from './weekday-labels';

// Select values are strings: '' means "all" and this stands for the uncategorized bucket (null in
// the filters). Not a valid category id (ids are UUIDs), so it never collides with a real one.
const UNCATEGORIZED_VALUE = 'uncategorized';
const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

interface ReportFilterBarProps {
  filters: ReportFilters;
  onChange: (filters: ReportFilters) => void;
  siteOptions: readonly SiteOption[];
  categories: readonly Category[];
}

interface FilterSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}

function FilterSelect({ label, value, onChange, children }: FilterSelectProps) {
  const selectId = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={selectId} className="text-muted-foreground text-xs">
        {label}
      </Label>
      <NativeSelect
        id={selectId}
        className="h-8 text-[13px]"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{translate('reportsFilterAll')}</option>
        {children}
      </NativeSelect>
    </div>
  );
}

function categoryFilterValue(filters: ReportFilters): string {
  const [selected] = filters.categoryIds;
  if (filters.categoryIds.length === 0) return '';
  return selected === null ? UNCATEGORIZED_VALUE : (selected ?? '');
}

function categoryIdFromValue(value: string): string | null | undefined {
  if (value === '') return undefined;
  return value === UNCATEGORIZED_VALUE ? null : value;
}

function SiteFilter({ filters, onChange, siteOptions }: ReportFilterBarProps) {
  return (
    <FilterSelect
      label={translate('reportsFilterSite')}
      value={filters.siteKeys[0] ?? ''}
      onChange={(value) => onChange(withSiteKey(filters, value === '' ? null : value))}
    >
      {siteOptions.map((site) => (
        <option key={site.siteKey} value={site.siteKey}>
          {site.displayName}
        </option>
      ))}
    </FilterSelect>
  );
}

function CategoryFilter({ filters, onChange, categories }: ReportFilterBarProps) {
  return (
    <FilterSelect
      label={translate('reportsFilterCategory')}
      value={categoryFilterValue(filters)}
      onChange={(value) => onChange(withCategoryId(filters, categoryIdFromValue(value)))}
    >
      <option value={UNCATEGORIZED_VALUE}>{translate('categoryUncategorized')}</option>
      {categories.map((category) => (
        <option key={category.id} value={category.id}>
          {category.name}
        </option>
      ))}
    </FilterSelect>
  );
}

function WeekdayFilter({ filters, onChange }: ReportFilterBarProps) {
  return (
    <div
      role="group"
      aria-label={translate('reportsFilterWeekdays')}
      className="flex flex-wrap gap-1.5 pb-0.5"
    >
      {WEEKDAYS.map((weekday) => (
        <ChoiceButton
          key={weekday}
          pressed={filters.weekdays.includes(weekday)}
          label={weekdayLabel(weekday)}
          onClick={() => onChange(toggleWeekday(filters, weekday))}
        />
      ))}
    </div>
  );
}

/** Site, category and day-of-week filters; every chart and table of the report respects them. */
export function ReportFilterBar(props: ReportFilterBarProps) {
  return (
    <div
      role="group"
      aria-label={translate('reportsFiltersLabel')}
      className="flex flex-wrap items-end gap-x-4 gap-y-3"
    >
      <SiteFilter {...props} />
      <CategoryFilter {...props} />
      <WeekdayFilter {...props} />
      {hasActiveFilters(props.filters) && (
        <Button variant="ghost" size="sm" onClick={() => props.onChange(NO_REPORT_FILTERS)}>
          {translate('reportsFiltersClear')}
        </Button>
      )}
    </div>
  );
}
