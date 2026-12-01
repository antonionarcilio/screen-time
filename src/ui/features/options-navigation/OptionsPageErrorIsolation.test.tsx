import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { OptionsPage } from './OptionsPage';

// The Reports section crashes on render, as the weekday tooltip once did.
vi.mock('@/ui/features/reports/ReportsSection', () => ({
  ReportsSection: () => {
    throw new Error('Reports exploded');
  },
}));

describe('OptionsPage when one section crashes', () => {
  beforeEach(() => {
    installEnglishTranslations();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it('shows the error in that tab only and keeps the other tabs usable', async () => {
    const user = userEvent.setup();
    render(<OptionsPage database={createMemoryScreenTimeDatabase()} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Reports exploded');
    expect(screen.getByRole('tab', { name: 'Data' })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Monitored sites' }));

    expect(await screen.findByRole('button', { name: 'Add site' })).toBeInTheDocument();
  });
});
