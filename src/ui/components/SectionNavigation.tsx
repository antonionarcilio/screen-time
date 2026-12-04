import { createContext, useContext } from 'react';

type GoToSection = (sectionValue: string) => void;

/** Provided by the options page so a card can send the user to another tab. */
export const SectionNavigationContext = createContext<GoToSection | null>(null);

const DO_NOTHING: GoToSection = () => undefined;

/**
 * Switches the options page to another section (such as "monitored-sites"). Outside the options
 * page (tests, gallery) there is nowhere to go and it does nothing.
 *
 * @example const goToSection = useSectionNavigation(); goToSection('categories')
 */
export function useSectionNavigation(): GoToSection {
  return useContext(SectionNavigationContext) ?? DO_NOTHING;
}
