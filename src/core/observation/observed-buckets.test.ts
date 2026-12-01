import { splitSpanIntoBuckets } from './observed-buckets';
import { totalObservedByHostname } from './observed-totals';

const HOUR = 3_600_000;
const MIDNIGHT_UTC = Date.UTC(2026, 0, 15);

describe('splitting an observed span into buckets', () => {
  it('names the local day, hour and hostname of each piece', () => {
    const span = {
      hostname: 'reddit.com',
      startedAt: MIDNIGHT_UTC - 600_000,
      endedAt: MIDNIGHT_UTC + 300_000,
    };

    expect(splitSpanIntoBuckets(span, 'UTC')).toEqual([
      { day: '2026-01-14', hour: 23, hostname: 'reddit.com', milliseconds: 600_000 },
      { day: '2026-01-15', hour: 0, hostname: 'reddit.com', milliseconds: 300_000 },
    ]);
  });

  it('uses the zone passed in for the day and hour', () => {
    const span = {
      hostname: 'reddit.com',
      startedAt: MIDNIGHT_UTC,
      endedAt: MIDNIGHT_UTC + HOUR / 2,
    };

    expect(splitSpanIntoBuckets(span, 'America/Sao_Paulo')).toEqual([
      { day: '2026-01-14', hour: 21, hostname: 'reddit.com', milliseconds: HOUR / 2 },
    ]);
  });

  it('returns nothing for an empty span', () => {
    expect(splitSpanIntoBuckets({ hostname: 'a.com', startedAt: 5, endedAt: 5 }, 'UTC')).toEqual(
      [],
    );
  });
});

describe('observed totals', () => {
  it('sums per hostname, largest first, ties by name', () => {
    const totals = totalObservedByHostname([
      { hostname: 'b.com', milliseconds: 5 },
      { hostname: 'a.com', milliseconds: 5 },
      { hostname: 'c.com', milliseconds: 20 },
      { hostname: 'b.com', milliseconds: 1 },
    ]);

    expect(totals).toEqual([
      { hostname: 'c.com', milliseconds: 20 },
      { hostname: 'b.com', milliseconds: 6 },
      { hostname: 'a.com', milliseconds: 5 },
    ]);
  });
});
