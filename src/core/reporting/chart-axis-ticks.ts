const MINUTE = 60_000;
const STEP_MINUTES = [15, 30, 60, 120, 180, 240, 360, 720, 1440];
const MAXIMUM_STEPS = 4;

function pickStep(maximumMilliseconds: number): number {
  const chosen = STEP_MINUTES.find(
    (minutes) => Math.ceil(maximumMilliseconds / (minutes * MINUTE)) <= MAXIMUM_STEPS,
  );
  return (chosen ?? STEP_MINUTES[STEP_MINUTES.length - 1] ?? 1440) * MINUTE;
}

/**
 * Evenly spaced duration ticks from zero up to the first multiple of the step that holds
 * `maximumMilliseconds`, with a step in whole quarter hours and at most four of them, so the daily
 * chart reads "0, 2h, 4h, 6h, 8h" instead of an odd HH:mm scale.
 *
 * @example chartAxisTicks(23_100_000) // [0, 7_200_000, 14_400_000, 21_600_000, 28_800_000]
 */
export function chartAxisTicks(maximumMilliseconds: number): number[] {
  const step = pickStep(maximumMilliseconds);
  const count = Math.max(1, Math.ceil(maximumMilliseconds / step));
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}
