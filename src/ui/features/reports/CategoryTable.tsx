import type { CategoryTotal } from '@/core/reporting/range-report';
import { translate } from '@/platform/translate';
import { TotalsTable } from './TotalsTable';

// Not a valid category id (ids are UUIDs), so it can never collide with a real category's row key.
const UNCATEGORIZED_ROW_KEY = 'uncategorized';

/** Time per category, largest first; sites with no category are their own "Uncategorized" row. */
export function CategoryTable(props: { categories: CategoryTotal[]; totalMilliseconds: number }) {
  const rows = props.categories.map((category) => ({
    key: category.categoryId ?? UNCATEGORIZED_ROW_KEY,
    label: category.name ?? translate('categoryUncategorized'),
    color: category.color,
    totalMilliseconds: category.totalMilliseconds,
  }));
  return (
    <TotalsTable
      rows={rows}
      totalMilliseconds={props.totalMilliseconds}
      titleId="reports-categories-title"
      labelHeader={translate('reportsColumnCategory')}
    />
  );
}
