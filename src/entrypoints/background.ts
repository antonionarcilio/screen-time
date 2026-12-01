import { openScreenTimeDatabase } from '@/storage/database';
import { registerTrackingListeners } from '@/tracking/register-tracking-listeners';

// Only registers listeners (synchronously, at top level) and delegates to src/tracking.
// Heartbeat alarm and orphan recovery are wired inside registerTrackingListeners.
export default defineBackground(() => {
  registerTrackingListeners({ database: openScreenTimeDatabase(), now: Date.now });
});
