// Names reserved for private networks and devices. Fixed on purpose (not a setting): the product
// promise is that internal tools and devices are never recorded, whatever the user configures.
const INTERNAL_USE_SUFFIXES = new Set(['localhost', 'local', 'internal', 'lan', 'home', 'corp']);
const IPV4_ADDRESS = /^\d{1,3}(\.\d{1,3}){3}$/;
const ALL_DIGITS = /^\d+$/;
const TRAILING_DOT = /\.$/;

/**
 * True for hostnames that are never recorded, observed or monitored: localhost, IPv4 and IPv6
 * addresses, single-label names (`router`) and internal-use names ending in `.local`, `.internal`,
 * `.lan`, `.home` or `.corp`.
 *
 * @example isAutomaticallySkippedHostname('192.168.1.5') // true
 * @example isAutomaticallySkippedHostname('nas.home') // true
 * @example isAutomaticallySkippedHostname('facebook.com') // false
 */
export function isAutomaticallySkippedHostname(hostname: string): boolean {
  const candidate = hostname.trim().toLowerCase().replace(TRAILING_DOT, '');
  // A URL writes an IPv6 host as "[::1]"; a colon can only be an address, never a DNS name.
  if (candidate.includes(':') || candidate.startsWith('[')) return true;
  if (IPV4_ADDRESS.test(candidate)) return true;
  const labels = candidate.split('.');
  if (labels.length < 2) return true;
  const topLevelName = labels[labels.length - 1]!;
  // A purely numeric last label is an address in an unusual notation, never a registrable name.
  return INTERNAL_USE_SUFFIXES.has(topLevelName) || ALL_DIGITS.test(topLevelName);
}
