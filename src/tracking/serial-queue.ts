/**
 * Runs tasks one after another in arrival order. Tracking events overlap (each one reads the
 * browser and storage asynchronously), and two of them interleaving would close the same interval
 * twice or lose one. A failed task is logged and must not block the ones queued after it.
 *
 * @example const enqueue = createSerialQueue(); await enqueue(async () => saveSomething())
 */
export function createSerialQueue(): (task: () => Promise<void>) => Promise<void> {
  let tail: Promise<void> = Promise.resolve();
  return (task) => {
    tail = tail.then(task).catch((error: unknown) => {
      console.error('Screen Time: tracking event failed', error);
    });
    return tail;
  };
}
