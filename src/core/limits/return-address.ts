function parseWebAddress(address: string | null): URL | null {
  if (address === null) return null;
  try {
    const parsed = new URL(address);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Where the block page sends the tab after a soft exit. Only http and https addresses are accepted
 * (anything else, such as javascript:, data:, chrome-extension: or file:, could run code or leave
 * the web, and the page address can be crafted by anyone). A missing, malformed or other-scheme
 * value falls back to the home page of the blocked site; null when there is no site to fall back to.
 *
 * @example resolveReturnAddress('javascript:alert(1)', 'facebook.com') // "https://facebook.com/"
 */
export function resolveReturnAddress(
  originalAddress: string | null,
  blockedHostname: string | null,
): string | null {
  const parsed = parseWebAddress(originalAddress);
  if (parsed !== null) return parsed.href;
  if (blockedHostname === null) return null;
  return `https://${blockedHostname}/`;
}
