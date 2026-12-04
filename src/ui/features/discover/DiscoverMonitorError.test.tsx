import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { addObservedSpan } from '@/storage/observed-bucket-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { DiscoverSection } from './DiscoverSection';

vi.mock('@/storage/monitoring-rule-repository', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/storage/monitoring-rule-repository')>()),
  addMonitoringRule: vi
    .fn()
    .mockRejectedValue(
      new Error('Invalid hostname pattern: got "odd.com", expected a hostname like "facebook.com"'),
    ),
}));

// Seam 2: a rule the repository refuses is reported next to the row, naming value and shape.
const readNow = () => Date.UTC(2026, 0, 15, 12);

describe('Discover Monitor action errors', () => {
  it('shows the rejection near the row and keeps the action available', async () => {
    installEnglishTranslations();
    const user = userEvent.setup();
    const database = createMemoryScreenTimeDatabase();
    const startedAt = Date.UTC(2026, 0, 15, 9);
    await addObservedSpan(
      database,
      { hostname: 'odd.com', startedAt, endedAt: startedAt + 60_000 },
      'UTC',
    );
    render(<DiscoverSection database={database} readNow={readNow} timeZone="UTC" />);

    const button = await screen.findByRole('button', { name: 'Monitor odd.com' });
    await user.click(button);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Could not monitor "odd.com"');
    expect(alert).toHaveTextContent('got "odd.com", expected a hostname like "facebook.com"');
    expect(button).toHaveAccessibleDescription(alert.textContent ?? '');
    expect(button).toBeEnabled();
  });
});
