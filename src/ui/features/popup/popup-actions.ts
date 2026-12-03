/**
 * What the popup can do besides reading; wired to storage by `usePopupActions`, faked in the gallery.
 * Every action resolves to whether it worked: a failure is reported by the popup, not thrown.
 */
export interface PopupActions {
  /** Saves the daily minutes of the site limit, creating a soft limit when the site has none. */
  saveAllowance: (ruleId: string, minutes: number) => Promise<boolean>;
  removeLimit: (ruleId: string) => Promise<boolean>;
  /** The "more minutes" Override of a soft limit. */
  grantExtraMinutes: (limitId: string) => Promise<boolean>;
  /** The "ignore for today" Override of a soft limit. */
  ignoreForToday: (limitId: string) => Promise<boolean>;
  openOptions: () => Promise<boolean>;
}

const resolved = () => Promise.resolve(true);

/** Actions that do nothing, for rendering the popup by props (gallery, tests). */
export const NO_POPUP_ACTIONS: PopupActions = {
  saveAllowance: resolved,
  removeLimit: resolved,
  grantExtraMinutes: resolved,
  ignoreForToday: resolved,
  openOptions: resolved,
};
