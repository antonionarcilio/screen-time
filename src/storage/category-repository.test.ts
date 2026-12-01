import { fakeBrowser } from 'wxt/testing/fake-browser';
import {
  addCategory,
  listCategories,
  onCategoriesChanged,
  removeCategory,
  updateCategory,
} from './category-repository';

const workDraft = { name: 'Work', color: '#4F46E5' };

describe('category repository', () => {
  it('starts empty and persists an added category in extension local storage', async () => {
    expect(await listCategories()).toEqual([]);

    const added = await addCategory(workDraft);

    expect(added).toMatchObject({ name: 'Work', color: '#4f46e5' });
    expect((await fakeBrowser.storage.local.get('categories')).categories).toEqual([added]);
  });

  it('rejects an empty name, a duplicate name and an invalid color without storing anything', async () => {
    await addCategory(workDraft);

    await expect(addCategory({ ...workDraft, name: '  ' })).rejects.toThrow(
      'Invalid category name: got "  ", expected a string of 1 to 40 characters',
    );
    await expect(addCategory({ ...workDraft, name: 'WORK' })).rejects.toThrow(
      'Duplicate category name: got "work"',
    );
    await expect(addCategory({ name: 'Video', color: 'red' })).rejects.toThrow(
      'Invalid category color: got "red"',
    );
    expect(await listCategories()).toHaveLength(1);
  });

  it('renames and recolors keeping the id, and refuses a rename to an existing name', async () => {
    const work = await addCategory(workDraft);
    await addCategory({ name: 'Video', color: '#dc2626' });

    const edited = await updateCategory(work.id, { name: 'Office', color: '#00ff00' });
    expect(edited).toEqual({ id: work.id, name: 'Office', color: '#00ff00' });
    await expect(updateCategory(work.id, { name: 'video', color: '#00ff00' })).rejects.toThrow(
      'Duplicate category name',
    );
    await expect(updateCategory('missing', workDraft)).rejects.toThrow('got id "missing"');
  });

  it('removes a category and rejects unknown ids', async () => {
    const work = await addCategory(workDraft);
    await removeCategory(work.id);
    expect(await listCategories()).toEqual([]);
    await expect(removeCategory(work.id)).rejects.toThrow('Unknown category');
  });

  it('serializes quick successive additions so none is lost', async () => {
    await Promise.all(['A', 'B', 'C'].map((name) => addCategory({ name, color: '#4f46e5' })));
    expect((await listCategories()).map((category) => category.name)).toEqual(['A', 'B', 'C']);
  });

  it('refuses to read corrupted stored categories and notifies subscribers of changes', async () => {
    const listener = vi.fn();
    const stop = onCategoriesChanged(listener);
    await addCategory(workDraft);
    expect(listener).toHaveBeenCalledTimes(1);
    stop();

    await fakeBrowser.storage.local.set({ categories: [{ id: 'x', name: '', color: 'nope' }] });
    await expect(listCategories()).rejects.toThrow('Invalid stored categories');
  });
});
