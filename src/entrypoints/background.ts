import { openScreenTimeDatabase } from '@/storage/database';
import { registerTrackingListeners } from '@/tracking/register-tracking-listeners';

// Only registers listeners (synchronously, at top level) and delegates to src/tracking.
// Idle/lock, heartbeat and orphan recovery arrive in later issues of #1.
export default defineBackground(() => {
  registerTrackingListeners({ database: openScreenTimeDatabase(), now: Date.now });
});
