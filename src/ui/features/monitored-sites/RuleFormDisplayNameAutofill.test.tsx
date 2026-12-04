import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { addMonitoringRule, listMonitoringRules } from '@/storage/monitoring-rule-repository';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { installEnglishTranslations } from '@/testing/install-translations';
import { stubResizeObserver } from '@/testing/stub-resize-observer';
import { MonitoredSitesSection } from './MonitoredSitesSection';

type User = ReturnType<typeof userEvent.setup>;

async function renderSection() {
  installEnglishTranslations();
  stubResizeObserver();
  render(<MonitoredSitesSection database={createMemoryScreenTimeDatabase()} />);
  await screen.findByRole('button', { name: 'Add site' });
}

async function openAddDialog(user: User) {
  await user.click(await screen.findByRole('button', { name: 'Add site' }));
}

const hostnameField = () => screen.getByLabelText('Domain');
const nameField = () => screen.getByLabelText('Display name');

describe('display name autofill in the add form', () => {
  it('fills the dictionary name while the hostname is typed, including subdomains', async () => {
    const user = userEvent.setup();
    await renderSection();
    await openAddDialog(user);
    await user.type(hostnameField(), 'm.youtube.com');
    expect(nameField()).toHaveValue('YouTube');
  });

  it('fills a capitalised main label for an unknown site', async () => {
    const user = userEvent.setup();
    await renderSection();
    await openAddDialog(user);
    await user.type(hostnameField(), 'www.some-shop.com.br');
    expect(nameField()).toHaveValue('Some Shop');
  });

  it('follows the hostname as it changes and clears with it', async () => {
    const user = userEvent.setup();
    await renderSection();
    await openAddDialog(user);
    await user.type(hostnameField(), 'x.com');
    expect(nameField()).toHaveValue('X');
    await user.clear(hostnameField());
    expect(nameField()).toHaveValue('');
    await user.type(hostnameField(), 'linkedin.com');
    expect(nameField()).toHaveValue('LinkedIn');
  });

  it('stops for good after the first manual edit of the name', async () => {
    const user = userEvent.setup();
    await renderSection();
    await openAddDialog(user);
    await user.type(hostnameField(), 'youtube.com');
    await user.type(nameField(), ' Videos');
    await user.clear(nameField());
    await user.type(hostnameField(), '2');
    expect(nameField()).toHaveValue('');
  });

  it('saves the autofilled name without a validation error', async () => {
    const user = userEvent.setup();
    await renderSection();
    await openAddDialog(user);
    await user.type(hostnameField(), 'linkedin.com');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add site' }));
    expect(await screen.findByRole('switch', { name: 'Monitor LinkedIn' })).toBeChecked();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(await listMonitoringRules()).toMatchObject([{ displayName: 'LinkedIn' }]);
  });

  it('starts autofilling again after a rule is saved', async () => {
    const user = userEvent.setup();
    await renderSection();
    await openAddDialog(user);
    await user.type(hostnameField(), 'x.com');
    await user.type(nameField(), '!');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add site' }));
    await screen.findByRole('switch', { name: 'Monitor X!' });
    await openAddDialog(user);
    await user.type(hostnameField(), 'reddit.com');
    expect(nameField()).toHaveValue('Reddit');
  });
});

describe('display name autofill when editing an existing rule', () => {
  async function openEditor(user: User) {
    await addMonitoringRule({
      hostnamePattern: 'facebook.com',
      displayName: 'My Feed',
      enabled: true,
    });
    await renderSection();
    await user.click(await screen.findByRole('button', { name: 'Edit My Feed' }));
    return within(screen.getByRole('dialog'));
  }

  it('keeps the saved name and the domain untouched when only the status changes', async () => {
    const user = userEvent.setup();
    const row = await openEditor(user);
    expect(row.getByLabelText('Domain')).toHaveValue('facebook.com');
    expect(row.getByLabelText('Display name')).toHaveValue('My Feed');
    await user.click(row.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('My Feed')).toBeInTheDocument();
    expect(await listMonitoringRules()).toMatchObject([
      { hostnamePattern: 'facebook.com', displayName: 'My Feed' },
    ]);
  });
});
