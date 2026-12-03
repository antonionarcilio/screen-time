import { summarizeSiteActivity, VISIT_GAP_MILLISECONDS } from './site-activity';

// UTC keeps the tests independent of the machine's time zone.
const at = (hour: number, minute = 0, dayOfMonth = 15) =>
  Date.UTC(2026, 0, dayOfMonth, hour, minute);
const minutes = (count: number) => count * 60_000;
const session = (startedAt: number, endedAt: number) => ({
  hostname: 'facebook.com',
  startedAt,
  endedAt,
});

function summarize(overrides: Partial<Parameters<typeof summarizeSiteActivity>[0]>) {
  return summarizeSiteActivity({
    intervals: [],
    openInterval: null,
    now: at(18),
    timeZone: 'UTC',
    ...overrides,
  });
}

describe('summarizeSiteActivity', () => {
  it('reports nothing when there is no data', () => {
    expect(summarize({})).toEqual({
      sessionCount: 0,
      visitCount: 0,
      currentSessionMilliseconds: 0,
    });
  });

  it('counts one interval as one session and one visit', () => {
    const result = summarize({ intervals: [session(at(9), at(9, 10))] });
    expect(result).toEqual({ sessionCount: 1, visitCount: 1, currentSessionMilliseconds: 0 });
  });

  it('keeps two sessions 4 minutes apart in one visit', () => {
    const result = summarize({
      intervals: [session(at(9), at(9, 10)), session(at(9, 14), at(9, 20))],
    });
    expect(result).toMatchObject({ sessionCount: 2, visitCount: 1 });
  });

  it('splits visits when the pause is exactly five minutes', () => {
    const gap = VISIT_GAP_MILLISECONDS;
    const result = summarize({
      intervals: [session(at(9), at(9, 10)), session(at(9, 10) + gap, at(9, 30))],
    });
    expect(result).toMatchObject({ sessionCount: 2, visitCount: 2 });
  });

  it('counts only the part of an interval that crossed midnight into today', () => {
    const result = summarize({ intervals: [session(at(23, 50, 14), at(0, 10))] });
    expect(result).toMatchObject({ sessionCount: 1, visitCount: 1 });
  });

  it('ignores an interval that lies fully outside today', () => {
    const yesterday = session(at(9, 0, 14), at(10, 0, 14));
    const tomorrow = session(at(9, 0, 16), at(10, 0, 16));
    expect(summarize({ intervals: [yesterday, tomorrow] })).toMatchObject({
      sessionCount: 0,
      visitCount: 0,
    });
  });

  it('gives the same answer for unsorted input', () => {
    const intervals = [
      session(at(12), at(12, 5)),
      session(at(9), at(9, 10)),
      session(at(9, 12), at(9, 15)),
    ];
    expect(summarize({ intervals })).toMatchObject({ sessionCount: 3, visitCount: 2 });
  });

  it('lets overlapping intervals share a visit, even one nested inside a long session', () => {
    const intervals = [
      session(at(9), at(10)),
      session(at(9, 10), at(9, 20)),
      session(at(9, 40), at(9, 50)),
    ];
    expect(summarize({ intervals })).toMatchObject({ sessionCount: 3, visitCount: 1 });
  });

  it('counts the open interval as a session ending now and reports its length', () => {
    const result = summarize({
      intervals: [session(at(9), at(9, 10))],
      openInterval: { hostname: 'facebook.com', startedAt: at(17, 40) },
    });
    expect(result).toEqual({
      sessionCount: 2,
      visitCount: 2,
      currentSessionMilliseconds: minutes(20),
    });
  });

  it('clips an open interval that started before midnight but keeps its full current length', () => {
    const result = summarize({
      now: at(0, 30),
      openInterval: { hostname: 'facebook.com', startedAt: at(23, 50, 14) },
    });
    expect(result).toEqual({
      sessionCount: 1,
      visitCount: 1,
      currentSessionMilliseconds: minutes(40),
    });
  });

  it('joins the open interval to the last session when the pause is under five minutes', () => {
    const result = summarize({
      intervals: [session(at(17, 30), at(17, 40))],
      openInterval: { hostname: 'facebook.com', startedAt: at(17, 44) },
    });
    expect(result).toMatchObject({ sessionCount: 2, visitCount: 1 });
  });
});
