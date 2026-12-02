const LIMIT_PARAMETER = 'limit';
const ORIGINAL_ADDRESS_PARAMETER = 'address';

export interface BlockPageParameters {
  limitId: string | null;
  /** The address the tab was on; only ever read from the block page's own address, never stored. */
  originalAddress: string | null;
}

/**
 * The query string of the block page address: which limit blocked the tab and the address the tab
 * was on. The original address lives only here, inside the browser's tab, so the extension never
 * writes it to its storage.
 *
 * @example buildBlockPageQuery('limit-1', 'https://facebook.com/home') // "?limit=limit-1&address=https%3A%2F%2Ffacebook.com%2Fhome"
 */
export function buildBlockPageQuery(limitId: string, originalAddress: string): string {
  const parameters = new URLSearchParams();
  parameters.set(LIMIT_PARAMETER, limitId);
  parameters.set(ORIGINAL_ADDRESS_PARAMETER, originalAddress);
  return `?${parameters.toString()}`;
}

/**
 * Reads the block page parameters back from `location.search`; a missing one is null.
 *
 * @example readBlockPageParameters('?limit=limit-1') // { limitId: 'limit-1', originalAddress: null }
 */
export function readBlockPageParameters(search: string): BlockPageParameters {
  const parameters = new URLSearchParams(search);
  return {
    limitId: parameters.get(LIMIT_PARAMETER),
    originalAddress: parameters.get(ORIGINAL_ADDRESS_PARAMETER),
  };
}
