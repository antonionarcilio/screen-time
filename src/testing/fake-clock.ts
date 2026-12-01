export interface FakeClock {
  now(): number;
  advance(milliseconds: number): void;
}

/**
 * Injectable clock for tests: time only moves when the test says so, so assertions on intervals
 * never depend on the wall clock (the core receives time as an argument).
 *
 * @example const clock = createFakeClock(1_700_000_000_000); clock.advance(5_000);
 */
export function createFakeClock(startEpochMilliseconds: number): FakeClock {
  if (!Number.isInteger(startEpochMilliseconds)) {
    throw new Error(
      `Invalid clock start: got ${startEpochMilliseconds}, expected an integer epoch in milliseconds`,
    );
  }
  let current = startEpochMilliseconds;
  return {
    now: () => current,
    advance: (milliseconds) => {
      current += milliseconds;
    },
  };
}
