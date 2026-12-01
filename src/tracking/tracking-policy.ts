import type { TrackingPolicy } from '@/core/session-tracking/session-tracking';
import type { Settings } from '@/schemas/settings';

/**
 * The settings that change which tabs count, as the core takes them. The exclusion list is empty
 * until it exists (it will be read from storage here), which classifies exactly as "no exclusions".
 *
 * @example const policy = buildTrackingPolicy(await loadSettings())
 */
export function buildTrackingPolicy(settings: Settings): TrackingPolicy {
  const { trackIncognito, countFullscreenAsActivity, monitoringMode } = settings;
  return { trackIncognito, countFullscreenAsActivity, monitoringMode, excludedHostnames: [] };
}
