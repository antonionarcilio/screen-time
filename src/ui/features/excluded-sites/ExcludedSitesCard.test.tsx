import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { addExcludedHostname, listExcludedHostnames } from '@/storage/exclusion-list-repository';
import { addMonitoringRule } from '@/storage/monitoring-rule-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { SettingsSection } from '@/ui/features/settings/SettingsSection';
import { ExcludedSitesCard } from './ExcludedSitesCard';

async function addTyped(user: ReturnType<typeof userEvent.setup>, typed: string) {
  await user.type(await screen.findByLabelText('Hostname to exclude'), typed);
  await user.click(screen.getByRole('button', { name: 'Exclude site' }));
}

// Seam 2: the Excluded sites card over the stored list and rules.
describe('Excluded sites card', () => {
  beforeEach(() => installEnglishTranslations());

  it('is part of the Settings tab', async () => {
    render(<SettingsSection />);
    expect(await screen.findByText('Excluded sites')).toBeInTheDocument();
  });

  it('adds a hostname normalized and lists it', async () => {
    const user = userEvent.setup();
    render(<ExcludedSitesCard />);
    await addTyped(user, 'WWW.Bank.com');

    expect(await screen.findByText('bank.com')).toBeInTheDocument();
    expect(await listExcludedHostnames()).toEqual(['bank.com']);
  });

  it('removes a hostname', async () => {
    const user = userEvent.setup();
    await addExcludedHostname('bank.com');
    render(<ExcludedSitesCard />);

    await user.click(await screen.findByRole('button', { name: 'Stop excluding bank.com' }));

    await vi.waitFor(async () => expect(await listExcludedHostnames()).toEqual([]));
    expect(await screen.findByText('No site is excluded.')).toBeInTheDocument();
  });

  it('rejects an invalid entry naming the value and the shape', async () => {
    const user = userEvent.setup();
    render(<ExcludedSitesCard />);
    await addTyped(user, 'https://bank.com/x');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('"https://bank.com/x" is not a valid site');
    expect(alert).toHaveTextContent('hostname like bank.example.com');
    expect(await listExcludedHostnames()).toEqual([]);
  });

  it('rejects a duplicate', async () => {
    const user = userEvent.setup();
    await addExcludedHostname('bank.com');
    render(<ExcludedSitesCard />);
    await screen.findByText('bank.com');
    await addTyped(user, 'bank.com');

    expect(await screen.findByRole('alert')).toHaveTextContent('"bank.com" is already excluded');
  });

  it('rejects a hostname covered by a monitored site, with an explanation', async () => {
    const user = userEvent.setup();
    await addMonitoringRule({ hostnamePattern: 'shop.com', displayName: 'Shop', enabled: false });
    render(<ExcludedSitesCard />);
    await addTyped(user, 'shop.com');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('silently disable your monitored site(s): shop.com');
    expect(within(document.body).queryByRole('listitem')).not.toBeInTheDocument();
    expect(await listExcludedHostnames()).toEqual([]);
  });
});
