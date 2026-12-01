import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { addCategory, listCategories } from '@/storage/category-repository';
import { addMonitoringRule, listMonitoringRules } from '@/storage/monitoring-rule-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { CategoriesSection } from './CategoriesSection';

async function renderSection() {
  installEnglishTranslations();
  render(<CategoriesSection />);
  await screen.findByRole('button', { name: 'Add category' });
}

async function addThroughForm(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.type(screen.getByLabelText('Category name'), name);
  await user.click(screen.getByRole('button', { name: 'Add category' }));
}

describe('CategoriesSection', () => {
  it('shows the empty state when there are no categories', async () => {
    await renderSection();
    expect(screen.getByText(/No categories yet/)).toBeInTheDocument();
  });

  it('creates a category and persists it', async () => {
    const user = userEvent.setup();
    await renderSection();

    await addThroughForm(user, '  Social networks ');

    expect(await screen.findByText('Social networks')).toBeInTheDocument();
    expect(await listCategories()).toMatchObject([{ name: 'Social networks' }]);
    expect(screen.getByLabelText('Category name')).toHaveValue('');
  });

  it('renames and recolors a category', async () => {
    const user = userEvent.setup();
    await addCategory({ name: 'Work', color: '#4f46e5' });
    await renderSection();

    await user.click(await screen.findByRole('button', { name: 'Edit category Work' }));
    const row = screen.getByRole('listitem');
    await user.clear(within(row).getByLabelText('Category name'));
    await user.type(within(row).getByLabelText('Category name'), 'Office');
    // userEvent cannot drive a color picker; a change event is what the browser fires.
    const colorInput = within(row).getByLabelText('Color') as HTMLInputElement;
    fireEvent.change(colorInput, { target: { value: '#00ff00' } });
    await user.click(within(row).getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Office')).toBeInTheDocument();
    expect(await listCategories()).toMatchObject([{ name: 'Office', color: '#00ff00' }]);
  });

  it('rejects an empty and a duplicate name naming the offending value', async () => {
    const user = userEvent.setup();
    await addCategory({ name: 'Work', color: '#4f46e5' });
    await renderSection();
    await screen.findByText('Work');

    await user.type(screen.getByLabelText('Category name'), '   ');
    await user.click(screen.getByRole('button', { name: 'Add category' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('"" is not a valid category name');

    await user.clear(screen.getByLabelText('Category name'));
    await addThroughForm(user, 'work');
    expect(await screen.findByRole('alert')).toHaveTextContent('"work" is already a category');
    expect(await listCategories()).toHaveLength(1);
  });

  it('deletes a category and leaves its sites uncategorized', async () => {
    const user = userEvent.setup();
    const work = await addCategory({ name: 'Work', color: '#4f46e5' });
    await addMonitoringRule({
      hostnamePattern: 'github.com',
      displayName: 'GitHub',
      enabled: true,
      categoryId: work.id,
    });
    await renderSection();

    await user.click(await screen.findByRole('button', { name: 'Remove category Work' }));

    expect(await screen.findByText(/No categories yet/)).toBeInTheDocument();
    expect(await listCategories()).toEqual([]);
    expect(await listMonitoringRules()).toHaveLength(1);
  });

  it('shows why the list could not be read when stored categories are corrupted', async () => {
    await fakeBrowser.storage.local.set({ categories: 'not a list' });
    installEnglishTranslations();
    render(<CategoriesSection />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not read your categories');
  });
});
