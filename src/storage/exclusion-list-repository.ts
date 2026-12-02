import { onLocalValueChanged, readLocalValue, writeLocalValue } from '@/platform/local-storage';
import { excludedHostnameListSchema } from '@/schemas/excluded-hostnames';
import {
  checkExcludedHostname,
  type ExcludedHostnameCheck,
} from '@/schemas/excluded-hostname-draft-check';
import { normalizeHostname } from '@/core/monitoring-rules/hostname';
import { parseOrThrow } from '@/schemas/parse-or-throw';
import { createMutationQueue } from './mutation-queue';
import { listMonitoringRules } from './monitoring-rule-repository';

/** Storage key of the exclusion list (a plain array of normalized hostnames); backups read it. */
export const EXCLUDED_HOSTNAMES_STORAGE_KEY = 'excludedHostnames';

const enqueueMutation = createMutationQueue();

/** Stored exclusion list, validated on every read. An empty store means nothing is excluded. */
export async function listExcludedHostnames(): Promise<string[]> {
  const stored = await readLocalValue(EXCLUDED_HOSTNAMES_STORAGE_KEY);
  if (stored === undefined) return [];
  return parseOrThrow(excludedHostnameListSchema, stored, 'stored exclusion list');
}

async function saveList(hostnames: readonly string[]): Promise<void> {
  const validList = parseOrThrow(excludedHostnameListSchema, hostnames, 'exclusion list to save');
  await writeLocalValue(EXCLUDED_HOSTNAMES_STORAGE_KEY, validList);
}

function describeRefusal(rawHostname: string, check: ExcludedHostnameCheck): string {
  const quoted = JSON.stringify(rawHostname);
  if (check.success) return '';
  if (check.problem === 'conflict') {
    const patterns = check.conflictingPatterns.join(', ');
    return `Conflicting excluded hostname: got ${quoted}, expected a hostname not covered by a monitored rule (it would disable: ${patterns}); remove the rule first`;
  }
  if (check.problem === 'duplicate') {
    return `Duplicate excluded hostname: got ${quoted}, expected a hostname that is not already excluded`;
  }
  return `Invalid excluded hostname: got ${quoted}, expected a hostname like "bank.example.com"`;
}

/**
 * Adds a hostname (covering its subdomains) to the exclusion list and returns it normalized. An
 * invalid or repeated hostname throws an error naming the value and the expected shape, and so
 * does one that a monitored rule (enabled or paused) covers: the exclusion would silently disable
 * that rule, so the rule has to be removed first.
 *
 * @example await addExcludedHostname('Bank.example.com') // 'bank.example.com'
 */
export function addExcludedHostname(rawHostname: unknown): Promise<string> {
  return enqueueMutation(async () => {
    const hostnames = await listExcludedHostnames();
    const check = checkExcludedHostname(
      String(rawHostname),
      hostnames,
      await listMonitoringRules(),
    );
    if (!check.success) throw new Error(describeRefusal(String(rawHostname), check));
    await saveList([...hostnames, check.hostname]);
    return check.hostname;
  });
}

/** Removes a hostname from the list; the sites it covered are recorded again from then on. */
export function removeExcludedHostname(rawHostname: string): Promise<void> {
  return enqueueMutation(async () => {
    const hostnames = await listExcludedHostnames();
    const hostname = normalizeHostname(rawHostname);
    if (!hostnames.includes(hostname)) {
      const known = hostnames.join(', ') || '(none)';
      throw new Error(
        `Unknown excluded hostname: got ${JSON.stringify(rawHostname)}, expected one of ${known}`,
      );
    }
    await saveList(hostnames.filter((candidate) => candidate !== hostname));
  });
}

/** Subscribes to exclusion list changes from any extension context. Returns the unsubscribe function. */
export function onExcludedHostnamesChanged(listener: () => void): () => void {
  return onLocalValueChanged(EXCLUDED_HOSTNAMES_STORAGE_KEY, listener);
}
