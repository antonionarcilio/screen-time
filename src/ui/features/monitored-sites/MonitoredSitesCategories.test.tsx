import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { addCategory, removeCategory } from '@/storage/category-repository';
import { addMonitoringRule, listMonitoringRules } from '@/storage/monitoring-rule-repository';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { installEnglishTranslations } from '@/testing/install-translations';
import { stubResizeObserver } from '@/testing/stub-resize-observer';
import { MonitoredSitesSection } from './MonitoredSitesSection';

const facebookDraft = { hostnamePattern: 'facebook.com', displayName: 'Facebook', enabled: true };

// The category select also lists these names as options; the table shows them as badges.
const summaryText = (text: string) => screen.findByText(text, { selector: '[data-slot="badge"]' });

async function renderSection() {
  installEnglishTranslations();
  stubResizeObserver();
  render(<MonitoredSitesSection database={createMemoryScreenTimeDatabase()} />);
  await screen.findByRole('button', { name: 'Add site' });
}

describe('MonitoredSitesSection categories', () => {
  it('adds a site with a chosen category', async () => {
    const user = userEvent.setup();
    const social = await addCategory({ name: 'Social', color: '#4f46e5' });
    await renderSection();

    await user.click(screen.getByRole('button', { name: 'Add site' }));
    await user.type(screen.getByLabelText('Domain'), 'facebook.com');
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Category' }), 'Social');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add site' }));

    expect(await screen.findByText('Facebook')).toBeInTheDocument();
    expect(await listMonitoringRules()).toMatchObject([{ categoryId: social.id }]);
    expect(await summaryText('Social')).toBeInTheDocument();
  });

  it('assigns a category to an existing site and can clear it again', async () => {
    const user = userEvent.setup();
    const social = await addCategory({ name: 'Social', color: '#4f46e5' });
    await addMonitoringRule(facebookDraft);
    await renderSection();
    expect(await summaryText('Uncategorized')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit Facebook' }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Category' }), 'Social');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await summaryText('Social')).toBeInTheDocument();
    expect(await listMonitoringRules()).toMatchObject([{ categoryId: social.id }]);

    await user.click(screen.getByRole('button', { name: 'Edit Facebook' }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Category' }), 'Uncategorized');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await summaryText('Uncategorized')).toBeInTheDocument();
    expect((await listMonitoringRules())[0]).not.toHaveProperty('categoryId');
  });

  it('shows a site as uncategorized after its category is deleted', async () => {
    const social = await addCategory({ name: 'Social', color: '#4f46e5' });
    await addMonitoringRule({ ...facebookDraft, categoryId: social.id });
    await renderSection();
    expect(await summaryText('Social')).toBeInTheDocument();

    await removeCategory(social.id);

    expect(await summaryText('Uncategorized')).toBeInTheDocument();
  });
});
