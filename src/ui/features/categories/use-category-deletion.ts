import { useState } from 'react';
import { limitsOfTarget } from '@/core/limits/limit-targets';
import { listLimits } from '@/storage/limit-repository';

/**
 * Drives the delete dialog of one category. The limit count is read when the user asks to delete,
 * never from a possibly stale view, because deleting a category also deletes its limits.
 *
 * @example const { limitCount, request, cancel } = useCategoryDeletion(category.id)
 */
export function useCategoryDeletion(categoryId: string) {
  const [limitCount, setLimitCount] = useState<number | null>(null);
  const request = async () => {
    const limits = await listLimits();
    setLimitCount(limitsOfTarget(limits, { kind: 'category', id: categoryId }).length);
  };
  return { limitCount, request, cancel: () => setLimitCount(null) };
}
