import { act, render, screen } from '@testing-library/react';
import { toast } from 'sonner';
import userEvent from '@testing-library/user-event';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { stubResizeObserver } from '@/testing/stub-resize-observer';
import { OptionsPage } from './OptionsPage';

describe('OptionsPage', () => {
  it('shows the toasts raised by its tabs', async () => {
    installEnglishTranslations();
    stubResizeObserver();
    render(<OptionsPage database={createMemoryScreenTimeDatabase()} />);

    act(() => void toast.success('Saved for the test'));

    expect(await screen.findByText('Saved for the test')).toBeInTheDocument();
    toast.dismiss();
  });

  it('opens on Reports and switches to Monitored sites with the tabs', async () => {
    installEnglishTranslations();
    stubResizeObserver();
    const user = userEvent.setup();
    render(<OptionsPage database={createMemoryScreenTimeDatabase()} />);

    expect(screen.getByRole('tab', { name: 'Reports', selected: true })).toBeInTheDocument();
    expect(await screen.findByText(/No time recorded/)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Monitored sites' }));

    expect(await screen.findByRole('button', { name: 'Add site' })).toBeInTheDocument();
    expect(screen.queryByText(/No time recorded/)).not.toBeInTheDocument();
  });

  it('opens the Categories tab', async () => {
    installEnglishTranslations();
    stubResizeObserver();
    const user = userEvent.setup();
    render(<OptionsPage database={createMemoryScreenTimeDatabase()} />);

    await user.click(screen.getByRole('tab', { name: 'Categories' }));

    expect(await screen.findByRole('button', { name: 'Add category' })).toBeInTheDocument();
  });

  it('opens the Limits tab', async () => {
    installEnglishTranslations();
    stubResizeObserver();
    const user = userEvent.setup();
    render(<OptionsPage database={createMemoryScreenTimeDatabase()} />);

    await user.click(screen.getByRole('tab', { name: 'Limits' }));

    expect(await screen.findByText('Daily limits')).toBeInTheDocument();
  });

  it('opens the Data tab', async () => {
    installEnglishTranslations();
    stubResizeObserver();
    const user = userEvent.setup();
    render(<OptionsPage database={createMemoryScreenTimeDatabase()} />);

    await user.click(screen.getByRole('tab', { name: 'Data' }));

    expect(await screen.findByRole('button', { name: 'Export data' })).toBeInTheDocument();
  });

  it('opens the Discover tab', async () => {
    installEnglishTranslations();
    stubResizeObserver();
    const user = userEvent.setup();
    render(<OptionsPage database={createMemoryScreenTimeDatabase()} />);

    await user.click(screen.getByRole('tab', { name: 'Discover' }));

    expect(await screen.findByText(/Monitoring of every site is off/)).toBeInTheDocument();
  });
});
