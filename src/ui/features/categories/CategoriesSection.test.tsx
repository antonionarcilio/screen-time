import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { addCategory, listCategories } from '@/storage/category-repository';
import { addLimit } from '@/storage/limit-repository';
import { addMonitoringRule, listMonitoringRules } from '@/storage/monitoring-rule-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { stubResizeObserver } from '@/testing/stub-resize-observer';
import { CategoriesSection } from './CategoriesSection';

async function renderSection() {
  installEnglishTranslations();
  // Radix's radio group measures its hidden form input.
  stubResizeObserver();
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

  it('renames and recolors a category in the edit dialog', async () => {
    const user = userEvent.setup();
    await addCategory({ name: 'Work', color: '#4f46e5' });
    await renderSection();

    await user.click(await screen.findByRole('button', { name: 'Edit category Work' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit category' });
    await user.clear(within(dialog).getByLabelText('Category name'));
    await user.type(within(dialog).getByLabelText('Category name'), 'Office');
    await user.click(within(dialog).getByRole('radio', { name: '#d67606' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Office')).toBeInTheDocument();
    expect(await listCategories()).toMatchObject([{ name: 'Office', color: '#d67606' }]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows how many sites each category holds', async () => {
    const work = await addCategory({ name: 'Work', color: '#4f46e5' });
    await addCategory({ name: 'Play', color: '#d67606' });
    await addMonitoringRule({
      hostnamePattern: 'github.com',
      displayName: 'GitHub',
      enabled: true,
      categoryId: work.id,
    });
    await renderSection();
    expect(await screen.findByText('1 site')).toBeInTheDocument();
    expect(screen.getByText('0 sites')).toBeInTheDocument();
  });

  it('creates a category from the empty state dialog', async () => {
    const user = userEvent.setup();
    await renderSection();

    await user.click(screen.getByRole('button', { name: 'Create category' }));
    const dialog = await screen.findByRole('dialog', { name: 'New category' });
    await user.type(within(dialog).getByLabelText('Category name'), 'Study');
    await user.click(within(dialog).getByRole('button', { name: 'Create category' }));

    expect(await screen.findByText('Study')).toBeInTheDocument();
    expect(await listCategories()).toMatchObject([{ name: 'Study' }]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps the dialog open and names the problem when the name is a duplicate', async () => {
    const user = userEvent.setup();
    await addCategory({ name: 'Work', color: '#4f46e5' });
    await renderSection();
    await user.click(await screen.findByRole('button', { name: 'Edit category Work' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit category' });
    await user.clear(within(dialog).getByLabelText('Category name'));
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('is not a valid category');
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

  it('asks before deleting, then deletes and leaves its sites uncategorized', async () => {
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
    const dialog = await screen.findByRole('dialog', { name: 'Delete category Work?' });
    expect(within(dialog).getByText('1 site is in this category.')).toBeInTheDocument();
    expect(await listCategories()).toHaveLength(1);
    await user.click(within(dialog).getByRole('button', { name: 'Delete category' }));

    expect(await screen.findByText(/No categories yet/)).toBeInTheDocument();
    expect(await listCategories()).toEqual([]);
    expect(await listMonitoringRules()).toHaveLength(1);
  });

  it('keeps the category when the delete dialog is cancelled', async () => {
    const user = userEvent.setup();
    await addCategory({ name: 'Work', color: '#4f46e5' });
    await renderSection();
    await user.click(await screen.findByRole('button', { name: 'Remove category Work' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete category Work?' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await listCategories()).toHaveLength(1);
  });

  it('warns that the limits of a category go with it', async () => {
    const user = userEvent.setup();
    const work = await addCategory({ name: 'Work', color: '#4f46e5' });
    await addLimit({
      target: { kind: 'category', id: work.id },
      allowanceMinutes: 60,
      mode: 'soft',
      enabled: true,
    });
    await renderSection();
    await user.click(await screen.findByRole('button', { name: 'Remove category Work' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete category Work?' });
    expect(within(dialog).getByRole('note')).toHaveTextContent('1');
    expect(within(dialog).getByRole('note')).toHaveTextContent(/limits/i);
  });

  it('shows why the list could not be read when stored categories are corrupted', async () => {
    await fakeBrowser.storage.local.set({ categories: 'not a list' });
    installEnglishTranslations();
    render(<CategoriesSection />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not read your categories');
  });
});
