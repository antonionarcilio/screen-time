import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { addCategory, listCategories } from '@/storage/category-repository';
import { addLimit, listLimits } from '@/storage/limit-repository';
import { addMonitoringRule, listMonitoringRules } from '@/storage/monitoring-rule-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { stubResizeObserver } from '@/testing/stub-resize-observer';
import { CategoriesSection } from '@/ui/features/categories/CategoriesSection';
import { MonitoredSitesSection } from '@/ui/features/monitored-sites/MonitoredSitesSection';

const settings = { allowanceMinutes: 60, mode: 'soft', enabled: true } as const;
const facebook = { hostnamePattern: 'facebook.com', displayName: 'Facebook', enabled: true };

describe('removing a site or category that has limits', () => {
  it('asks first, stating how many limits will go, and removes the site with its limit', async () => {
    installEnglishTranslations();
    const user = userEvent.setup();
    const rule = await addMonitoringRule(facebook);
    await addLimit({ target: { kind: 'rule', id: rule.id }, ...settings });
    render(<MonitoredSitesSection />);

    await user.click(await screen.findByRole('button', { name: 'Remove Facebook' }));

    expect(screen.getByRole('dialog')).toHaveTextContent('will also remove its limits: 1');
    expect(await listMonitoringRules()).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Remove with limits' }));
    expect(await screen.findByText(/No sites/i)).toBeInTheDocument();
    expect(await listLimits()).toEqual([]);
  });

  it('keeps the site and its limit when the confirmation is cancelled', async () => {
    installEnglishTranslations();
    const user = userEvent.setup();
    const rule = await addMonitoringRule(facebook);
    await addLimit({ target: { kind: 'rule', id: rule.id }, ...settings });
    render(<MonitoredSitesSection />);

    await user.click(await screen.findByRole('button', { name: 'Remove Facebook' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(await screen.findByRole('button', { name: 'Remove Facebook' })).toBeInTheDocument();
    expect(await listMonitoringRules()).toHaveLength(1);
    expect(await listLimits()).toHaveLength(1);
  });

  it('removes a site without a limit straight away, with no question', async () => {
    installEnglishTranslations();
    const user = userEvent.setup();
    await addMonitoringRule(facebook);
    render(<MonitoredSitesSection />);

    await user.click(await screen.findByRole('button', { name: 'Remove Facebook' }));

    expect(await screen.findByText(/No sites/i)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('asks before removing a category and counts its limit', async () => {
    installEnglishTranslations();
    stubResizeObserver();
    const user = userEvent.setup();
    const category = await addCategory({ name: 'Social', color: '#4f46e5' });
    await addLimit({ target: { kind: 'category', id: category.id }, ...settings });
    render(<CategoriesSection />);

    await user.click(await screen.findByRole('button', { name: 'Remove category Social' }));

    expect(await screen.findByRole('note')).toHaveTextContent(
      'Limits on this category will also be removed: 1',
    );
    await user.click(screen.getByRole('button', { name: 'Delete category' }));
    expect(await screen.findByText(/No categories yet/)).toBeInTheDocument();
    expect(await listCategories()).toEqual([]);
    expect(await listLimits()).toEqual([]);
  });
});
