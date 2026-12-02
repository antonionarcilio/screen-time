import type { TrackingPolicy } from '@/core/session-tracking/session-tracking';
import type { Settings } from '@/schemas/settings';

/**
 * The settings and the exclusion list that change which tabs count, as the core takes them.
 *
 * @example const policy = buildTrackingPolicy(await loadSettings(), await listExcludedHostnames())
 */
export function buildTrackingPolicy(
  settings: Settings,
  excludedHostnames: readonly string[],
): TrackingPolicy {
  const { trackIncognito, countFullscreenAsActivity, monitoringMode } = settings;
  return { trackIncognito, countFullscreenAsActivity, monitoringMode, excludedHostnames };
}
