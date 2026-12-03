import { createContext, useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * undefined: no header around (render in place). null: the header exists but its slot is not
 * mounted yet. An element: where the actions go.
 */
export const SectionHeaderSlotContext = createContext<HTMLElement | null | undefined>(undefined);

/**
 * Puts the actions of a section (its "Add" button) in the page header, to the right of the title,
 * where the design shows them. Without a header around (tests, gallery) they render in place.
 *
 * @example <SectionHeaderActions><Button>Add site</Button></SectionHeaderActions>
 */
export function SectionHeaderActions({ children }: { children: ReactNode }) {
  const slot = useContext(SectionHeaderSlotContext);
  if (slot === undefined) return <>{children}</>;
  return slot ? createPortal(children, slot) : null;
}
