import { useEffect, useState } from 'react';
import type { Category } from '@/schemas/category';
import { listCategories, onCategoriesChanged } from '@/storage/category-repository';

export type CategoriesState =
  | { status: 'loading' }
  | { status: 'failed'; detail: string }
  | { status: 'ready'; categories: Category[] };

/**
 * Live view of the stored categories: loads once and reloads whenever local storage reports a
 * change, so edits made in another tab show up without a refresh.
 *
 * @example const state = useCategories(); if (state.status === 'ready') state.categories
 */
export function useCategories(): CategoriesState {
  const [state, setState] = useState<CategoriesState>({ status: 'loading' });
  useEffect(() => {
    let active = true;
    const reload = () =>
      listCategories().then(
        (categories) => active && setState({ status: 'ready', categories }),
        (error: Error) => active && setState({ status: 'failed', detail: error.message }),
      );
    void reload();
    const stopListening = onCategoriesChanged(reload);
    return () => {
      active = false;
      stopListening();
    };
  }, []);
  return state;
}

const NO_CATEGORIES: Category[] = [];

/** The categories to offer in a picker or report: empty until loaded or when unreadable. */
export function readyCategories(state: CategoriesState): Category[] {
  return state.status === 'ready' ? state.categories : NO_CATEGORIES;
}
