import type { SessionTracker, SessionTrackerDependencies } from './session-tracker';
import { recoverOrphanAt, stampHeartbeatAt } from './orphan-storage';

/**
 * The tracker's orphan and heartbeat operations, queued behind the browser events so they never
 * interleave with one. `at` is taken when the call is made, like for events.
 */
export function createOrphanControls(
  dependencies: SessionTrackerDependencies,
  enqueue: (task: () => Promise<void>) => Promise<void>,
): Pick<SessionTracker, 'recoverOrphan' | 'stampHeartbeat'> {
  return {
    async recoverOrphan() {
      const at = dependencies.now();
      let recovered = false;
      await enqueue(async () => {
        recovered = await recoverOrphanAt(dependencies.database, at);
      });
      return recovered;
    },
    stampHeartbeat() {
      const at = dependencies.now();
      return enqueue(() => stampHeartbeatAt(at));
    },
  };
}
