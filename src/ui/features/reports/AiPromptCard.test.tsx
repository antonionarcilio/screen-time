import { configure, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { afterEach, beforeEach, vi } from 'vitest';
import { addInterval } from '@/storage/interval-repository';
import { addMonitoringRule } from '@/storage/monitoring-rule-repository';
import { loadAiPromptOptions, updateAiPromptOptions } from '@/storage/ai-prompt-options-repository';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { stubResizeObserver } from '@/testing/stub-resize-observer';
import { Toaster } from '@/ui/components/ui/sonner';
import { ReportsSection } from './ReportsSection';

const SAO_PAULO = 'America/Sao_Paulo';
const local = (dayOffset: number, hour: number, minute = 0) =>
  Date.UTC(2026, 2, 15 + dayOffset, hour + 3, minute);

function renderReports() {
  const database = createMemoryScreenTimeDatabase();
  render(
    <>
      <ReportsSection database={database} timeZone={SAO_PAULO} />
      <Toaster />
    </>,
  );
  return database;
}

async function recordFacebookTime(database: ReturnType<typeof renderReports>) {
  await addMonitoringRule({
    hostnamePattern: 'facebook.com',
    displayName: 'Facebook',
    enabled: true,
  });
  await addInterval(database, {
    hostname: 'm.facebook.com',
    startedAt: local(-1, 9),
    endedAt: local(-1, 10, 30),
  });
}

const card = () => screen.findByRole('region', { name: 'AI analysis' });
const previewOf = async () =>
  (await within(await card()).findByTestId('ai-prompt-preview')).textContent;
const switchNamed = async (name: string) => within(await card()).findByRole('switch', { name });

beforeEach(() => {
  // The preview waits for the insight queries too, which are slow when the whole suite runs at once.
  configure({ asyncUtilTimeout: 5000 });
  installEnglishTranslations();
  stubResizeObserver();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(local(0, 12));
});

afterEach(() => {
  // Sonner keeps its toasts in a module-level store that outlives each render.
  toast.dismiss();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('AiPromptCard', () => {
  it('previews the prompt of the range the tab shows, with the spec defaults', async () => {
    await recordFacebookTime(renderReports());
    await waitFor(async () => expect(await previewOf()).toContain('Total: 1h 30min'));
    expect(await previewOf()).toContain('Analyse my browser use in the week of 03/09 to 03/15');
    expect(await switchNamed('Compare with the previous period')).toBeChecked();
    expect(await switchNamed('Include site names')).not.toBeChecked();
    expect(await card()).toHaveTextContent('~');
  });

  it('keeps site names out of the prompt until the user switches them on, and remembers it', async () => {
    const user = userEvent.setup();
    await recordFacebookTime(renderReports());
    await waitFor(async () => expect(await previewOf()).toContain('Total: 1h 30min'));
    expect(await previewOf()).not.toMatch(/Facebook|facebook/);

    await user.click(await switchNamed('Include site names'));

    await waitFor(async () =>
      expect(await previewOf()).toContain('Most used sites: Facebook 1h 30min'),
    );
    await waitFor(async () => expect((await loadAiPromptOptions()).includeSiteNames).toBe(true));
  });

  it('enables the sessions switch once the range has sessions, and keeps limits off while no limit is enabled', async () => {
    await recordFacebookTime(renderReports());
    await waitFor(async () => expect(await switchNamed('Include sessions')).toBeEnabled());
    await waitFor(async () => expect(await previewOf()).toContain('Sessions: 1'));
    expect(await switchNamed('Include limits and adherence')).toBeDisabled();
  });

  it('loads the stored options and changes the goal and context', async () => {
    const user = userEvent.setup();
    await updateAiPromptOptions({ compareWithPrevious: false, goal: 'planWeek' });
    await recordFacebookTime(renderReports());
    expect(await switchNamed('Compare with the previous period')).not.toBeChecked();
    await waitFor(async () => expect(await previewOf()).toContain('Goal: plan the next week.'));

    await user.click(within(await card()).getByRole('button', { name: 'Patterns' }));
    await user.type(within(await card()).getByLabelText('Context (optional)'), 'Night shifts');

    await waitFor(async () =>
      expect(await previewOf()).toContain('Goal: understand my usage patterns.'),
    );
    expect(await previewOf()).toContain('User context: Night shifts');
    await waitFor(async () => expect((await loadAiPromptOptions()).context).toBe('Night shifts'));
  });

  it('writes to the clipboard only when the user clicks "Copy prompt", then confirms with a toast', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    await recordFacebookTime(renderReports());
    await waitFor(async () => expect(await previewOf()).toContain('Total: 1h 30min'));
    await user.click(await switchNamed('Include site names'));
    expect(writeText).not.toHaveBeenCalled();

    const shown = await previewOf();
    await user.click(within(await card()).getByRole('button', { name: 'Copy prompt' }));

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(shown);
    expect(await screen.findByText('Prompt copied to the clipboard')).toBeInTheDocument();
  });

  it('names the cause in an error toast when the clipboard refuses', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(
      new Error('Document is not focused'),
    );
    await recordFacebookTime(renderReports());
    await waitFor(async () => expect(await previewOf()).toContain('Total: 1h 30min'));

    await user.click(within(await card()).getByRole('button', { name: 'Copy prompt' }));

    expect(
      await screen.findByText('Could not copy the prompt: Document is not focused'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Prompt copied to the clipboard')).not.toBeInTheDocument();
  });

  it('shows a message and disables copying when the range has no data', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    renderReports();
    expect(await within(await card()).findByText(/no prompt to copy/)).toBeInTheDocument();
    const copy = within(await card()).getByRole('button', { name: 'Copy prompt' });
    expect(copy).toBeDisabled();
    await user.click(copy);
    expect(writeText).not.toHaveBeenCalled();
    expect(within(await card()).queryByTestId('ai-prompt-preview')).not.toBeInTheDocument();
  });

  it('states that nothing leaves the extension and makes no network request', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    await recordFacebookTime(renderReports());
    await waitFor(async () => expect(await previewOf()).toContain('Total: 1h 30min'));
    expect(await card()).toHaveTextContent('Nothing is sent by the extension');
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
