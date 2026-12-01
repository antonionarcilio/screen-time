/**
 * Serializes read-modify-write mutations on one storage key: two quick changes cannot overwrite
 * each other. A failed mutation must not block the ones queued after it.
 *
 * @example const enqueueMutation = createMutationQueue(); await enqueueMutation(async () => save())
 */
export function createMutationQueue(): <Result>(
  mutation: () => Promise<Result>,
) => Promise<Result> {
  let pendingMutation: Promise<unknown> = Promise.resolve();
  return (mutation) => {
    const result = pendingMutation.then(mutation);
    pendingMutation = result.catch(() => undefined);
    return result;
  };
}
