import { useCallback, useState } from 'react';

/** What a chart needs to take part in a linked selection. */
export interface SelectionProps {
  selectedKey: string | null;
  onToggle: (key: string) => void;
  /** Shows everything again; offered as a visible control while something is selected. */
  onClear: () => void;
}

export function toSelectionProps(selection: ToggleSelection): SelectionProps {
  return {
    selectedKey: selection.selectedKey,
    onToggle: selection.toggle,
    onClear: selection.clear,
  };
}

export interface ToggleSelection {
  /** The picked key, or null when everything is shown. Always one of the available keys. */
  selectedKey: string | null;
  /** Picks the key, or clears the selection when it is already the picked one. */
  toggle: (key: string) => void;
  clear: () => void;
}

/**
 * Single selection shared by linked charts. It is view state only: never a data filter, never
 * persisted. A selection whose key left `availableKeys` (the data changed) is dropped.
 *
 * @example const sites = useToggleSelection(rows.map((row) => row.key))
 */
export function useToggleSelection(availableKeys: readonly string[]): ToggleSelection {
  const [picked, setPicked] = useState<string | null>(null);
  const isAvailable = picked !== null && availableKeys.includes(picked);
  // Adjusting state while rendering (instead of in an effect) drops the stale pick without an
  // extra paint with the old selection; it also does not come back if the key returns later.
  if (picked !== null && !isAvailable) setPicked(null);
  const selectedKey = isAvailable ? picked : null;
  const toggle = useCallback(
    (key: string) => setPicked((current) => (current === key ? null : key)),
    [],
  );
  const clear = useCallback(() => setPicked(null), []);
  return { selectedKey, toggle, clear };
}

/** True when a selection exists and it is not `key`: the item is shown dimmed. */
export function isDimmed(selectedKey: string | null, key: string): boolean {
  return selectedKey !== null && selectedKey !== key;
}
