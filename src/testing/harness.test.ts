import { fakeBrowser } from 'wxt/testing/fake-browser';
import { onTabActivated } from '@/platform/tabs';
import { createFakeClock } from './fake-clock';
import { createMemoryDatabase } from './memory-database';

// Seam 1 smoke: simulated browser event in, stored row out, with an injected clock and an
// in-memory database. Real tracking tests will reuse exactly this wiring.
describe('test harness', () => {
  it('stores a row when a simulated tab activation reaches a platform listener', async () => {
    const clock = createFakeClock(1_700_000_000_000);
    const database = createMemoryDatabase('smoke', { activations: '++id, activatedAtMs' });
    onTabActivated(async ({ tabId }) => {
      await database.table('activations').add({ tabId, activatedAtMs: clock.now() });
    });

    clock.advance(5_000);
    await fakeBrowser.tabs.onActivated.trigger({ tabId: 7, windowId: 1 });

    const rows = await database.table('activations').toArray();
    expect(rows).toMatchObject([{ tabId: 7, activatedAtMs: 1_700_000_005_000 }]);
  });
});
