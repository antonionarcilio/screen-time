import type { ScreenTimeDatabase } from './database';
import { addExcludedHostname } from './exclusion-list-repository';
import { deleteObservedBucketsOfHostname } from './observed-bucket-repository';

/**
 * The Discover "Exclude" action: adds the hostname to the exclusion list first (so nothing new
 * is recorded while the old data goes), then deletes what was recorded for it and its
 * subdomains. If the list refuses the hostname nothing is deleted. Returns the buckets removed.
 *
 * @example await excludeObservedSite(database, 'reddit.com')
 */
export async function excludeObservedSite(
  database: ScreenTimeDatabase,
  hostname: string,
): Promise<number> {
  const excludedHostname = await addExcludedHostname(hostname);
  return deleteObservedBucketsOfHostname(database, excludedHostname);
}
