import { fakeBrowser } from 'wxt/testing/fake-browser';
import { describe, expect, it, vi } from 'vitest';
import {
  AI_PROMPT_OPTIONS_STORAGE_KEY,
  loadAiPromptOptions,
  onAiPromptOptionsChanged,
  updateAiPromptOptions,
} from './ai-prompt-options-repository';

describe('ai prompt options repository', () => {
  it('loads the defaults when nothing was saved', async () => {
    expect(await loadAiPromptOptions()).toMatchObject({
      compareWithPrevious: true,
      includeSiteNames: false,
      goal: 'lessDistraction',
      context: '',
    });
  });

  it('saves a change and keeps the other options', async () => {
    await updateAiPromptOptions({ includeSiteNames: true });
    await updateAiPromptOptions({ goal: 'patterns' });
    expect(await loadAiPromptOptions()).toMatchObject({
      includeSiteNames: true,
      goal: 'patterns',
      includeHistory: true,
    });
  });

  it('rejects an invalid change and writes nothing', async () => {
    await expect(updateAiPromptOptions({ goal: 'nonsense' })).rejects.toThrow(
      /Invalid AI prompt options change.*Invalid goal: got "nonsense"/,
    );
    expect(await fakeBrowser.storage.local.get(AI_PROMPT_OPTIONS_STORAGE_KEY)).toEqual({});
  });

  it('reads a corrupted stored value as the defaults instead of throwing', async () => {
    await fakeBrowser.storage.local.set({ [AI_PROMPT_OPTIONS_STORAGE_KEY]: 'corrupted' });
    expect((await loadAiPromptOptions()).goal).toBe('lessDistraction');
  });

  it('tells listeners when the options change', async () => {
    const listener = vi.fn();
    const stop = onAiPromptOptionsChanged(listener);
    await updateAiPromptOptions({ includeHistory: false });
    expect(listener).toHaveBeenCalled();
    stop();
  });
});
