import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { addMonitoringRule, listMonitoringRules } from '@/storage/monitoring-rule-repository';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { installEnglishTranslations } from '@/testing/install-translations';
import { stubResizeObserver } from '@/testing/stub-resize-observer';
import { MonitoredSitesSection } from './MonitoredSitesSection';

const facebookDraft = { hostnamePattern: 'facebook.com', displayName: 'Facebook', enabled: true };

async function renderSection() {
  installEnglishTranslations();
  stubResizeObserver();
  render(<MonitoredSitesSection database={createMemoryScreenTimeDatabase()} />);
  await screen.findByRole('button', { name: 'Add site' });
}

async function fillAddForm(
  user: ReturnType<typeof userEvent.setup>,
  hostname: string,
  name: string,
) {
  await user.click(screen.getByRole('button', { name: 'Add site' }));
  await user.type(screen.getByLabelText('Domain'), hostname);
  const nameInput = screen.getByLabelText('Display name');
  await user.clear(nameInput);
  await user.type(nameInput, name);
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add site' }));
}

describe('MonitoredSitesSection', () => {
  it('shows the empty state when there are no rules', async () => {
    await renderSection();
    expect(screen.getByText(/No monitored sites yet/)).toBeInTheDocument();
  });

  it('opens the add dialog from the empty state too', async () => {
    const user = userEvent.setup();
    await renderSection();

    await user.click(screen.getByRole('button', { name: 'Add first site' }));

    expect(screen.getByRole('dialog', { name: 'Add site' })).toBeInTheDocument();
  });

  it('adds a rule, lists it normalized and persists it', async () => {
    const user = userEvent.setup();
    await renderSection();

    await fillAddForm(user, 'WWW.Facebook.com', 'Facebook');

    expect(await screen.findByText('facebook.com')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Monitor Facebook' })).toBeChecked();
    expect(await listMonitoringRules()).toMatchObject([{ hostnamePattern: 'facebook.com' }]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('adds a rule that starts disabled when the dialog switch is turned off', async () => {
    const user = userEvent.setup();
    await renderSection();

    await user.click(screen.getByRole('button', { name: 'Add site' }));
    await user.click(screen.getByRole('switch', { name: 'Monitor this site' }));
    await user.type(screen.getByLabelText('Domain'), 'facebook.com');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add site' }));

    expect(await screen.findByRole('switch', { name: 'Monitor Facebook' })).not.toBeChecked();
    expect(await listMonitoringRules()).toMatchObject([{ enabled: false }]);
  });

  it('closes the add dialog with Cancel and stores nothing', async () => {
    const user = userEvent.setup();
    await renderSection();

    await user.click(screen.getByRole('button', { name: 'Add site' }));
    await user.type(screen.getByLabelText('Domain'), 'facebook.com');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await listMonitoringRules()).toEqual([]);
  });

  it('lists rules that were already stored (persistence across reloads)', async () => {
    await addMonitoringRule(facebookDraft);
    await renderSection();
    expect(await screen.findByText('Facebook')).toBeInTheDocument();
  });

  it('edits a rule and keeps the change', async () => {
    const user = userEvent.setup();
    await addMonitoringRule(facebookDraft);
    await renderSection();

    await user.click(await screen.findByRole('button', { name: 'Edit Facebook' }));
    const nameInput = screen.getByLabelText('Display name');
    await user.clear(nameInput);
    await user.type(nameInput, 'Meta Facebook');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Meta Facebook')).toBeInTheDocument();
    expect(await listMonitoringRules()).toMatchObject([{ displayName: 'Meta Facebook' }]);
  });

  it('leaves the rule untouched when editing is cancelled', async () => {
    const user = userEvent.setup();
    await addMonitoringRule(facebookDraft);
    await renderSection();

    await user.click(await screen.findByRole('button', { name: 'Edit Facebook' }));
    await user.type(screen.getByLabelText('Display name'), ' extra');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Facebook')).toBeInTheDocument();
  });

  it('removes the site from the edit dialog', async () => {
    const user = userEvent.setup();
    await addMonitoringRule(facebookDraft);
    await renderSection();

    await user.click(await screen.findByRole('button', { name: 'Edit Facebook' }));
    await user.click(screen.getByRole('button', { name: 'Remove site' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove site' }),
    );

    expect(await screen.findByText(/No monitored sites yet/)).toBeInTheDocument();
    expect(await listMonitoringRules()).toEqual([]);
  });

  it('disables and re-enables a rule without deleting it', async () => {
    const user = userEvent.setup();
    await addMonitoringRule(facebookDraft);
    await renderSection();

    const toggle = await screen.findByRole('switch', { name: 'Monitor Facebook' });
    await user.click(toggle);
    expect(toggle).not.toBeChecked();
    expect(await listMonitoringRules()).toMatchObject([{ enabled: false }]);

    await user.click(toggle);
    expect(await listMonitoringRules()).toMatchObject([{ enabled: true }]);
  });

  it('removes a rule', async () => {
    const user = userEvent.setup();
    await addMonitoringRule(facebookDraft);
    await renderSection();

    await user.click(await screen.findByRole('button', { name: 'Remove Facebook' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove site' }),
    );

    expect(await screen.findByText(/No monitored sites yet/)).toBeInTheDocument();
    expect(await listMonitoringRules()).toEqual([]);
  });

  it('shows the offending value and expected shape for an invalid hostname', async () => {
    const user = userEvent.setup();
    await renderSection();

    await fillAddForm(user, 'https://facebook.com/feed', 'Facebook');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('"https://facebook.com/feed" is not a valid site');
    expect(alert).toHaveTextContent('hostname like facebook.com');
    expect(screen.getByLabelText('Domain')).toBeInvalid();
    expect(await listMonitoringRules()).toEqual([]);
  });

  it('uses the domain as the name when the display name is left empty', async () => {
    const user = userEvent.setup();
    await renderSection();

    await fillAddForm(user, 'WWW.Facebook.com', '   ');

    expect(await screen.findByRole('switch', { name: 'Monitor facebook.com' })).toBeChecked();
    expect(await listMonitoringRules()).toMatchObject([{ displayName: 'facebook.com' }]);
  });

  it('shows an error for a display name that is too long', async () => {
    const user = userEvent.setup();
    await renderSection();

    await fillAddForm(user, 'facebook.com', 'x'.repeat(81));

    expect(await screen.findByRole('alert')).toHaveTextContent('is not a valid display name');
  });

  it('rejects a duplicate rule naming the value, including a www variant', async () => {
    const user = userEvent.setup();
    await addMonitoringRule(facebookDraft);
    await renderSection();
    await screen.findByText('Facebook');

    await fillAddForm(user, 'www.facebook.com', 'Facebook again');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '"www.facebook.com" is already in your list',
    );
    expect(await listMonitoringRules()).toHaveLength(1);
  });

  it('shows the domain read-only when editing, with the note that it cannot be changed', async () => {
    const user = userEvent.setup();
    await addMonitoringRule(facebookDraft);
    await renderSection();

    await user.click(await screen.findByRole('button', { name: 'Edit Facebook' }));

    expect(screen.getByLabelText('Domain')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('Domain')).toHaveValue('facebook.com');
    expect(screen.getByText('The domain cannot be changed.')).toBeInTheDocument();
  });

  it('shows why the list could not be read when stored rules are corrupted', async () => {
    await fakeBrowser.storage.local.set({ monitoringRules: 'not a list' });
    installEnglishTranslations();
    render(<MonitoredSitesSection database={createMemoryScreenTimeDatabase()} />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not read your monitored sites',
    );
  });
});
