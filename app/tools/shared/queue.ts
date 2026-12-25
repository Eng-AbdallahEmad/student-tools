/**
 * Does one thing after another, because two open images or files at the same
 * time can be too much for a weak phone. What is no longer wanted when its turn
 * comes is left out, and rejects with the reason of its signal.
 */
export function createQueue() {
  let last: Promise<unknown> = Promise.resolve();
  return <Result>(
    signal: AbortSignal,
    work: () => Promise<Result>,
  ): Promise<Result> => {
    const result = last.then(() => {
      signal.throwIfAborted();
      return work();
    });
    last = result.catch(() => {});
    return result;
  };
}
