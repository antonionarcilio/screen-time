import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { installEnglishTranslations } from '@/testing/install-translations';
import { createMemoryScreenTimeDatabase } from '@/testing/memory-screen-time-database';
import { stubResizeObserver } from '@/testing/stub-resize-observer';
import { OptionsPage } from './OptionsPage';

const TAB_NAMES = [
  'Reports',
  'Monitored sites',
  'Categories',
  'Limits',
  'Discover',
  'Settings',
  'Data',
];

function renderPage() {
  installEnglishTranslations();
  stubResizeObserver();
  render(<OptionsPage database={createMemoryScreenTimeDatabase()} />);
}

function useViewportWidth(width: number) {
  const original = window.innerWidth;
  window.innerWidth = width;
  return () => {
    window.innerWidth = original;
  };
}

describe('OptionsPage sidebar', () => {
  it('lists every tab in a vertical tablist', () => {
    renderPage();

    const tablist = screen.getByRole('tablist', { name: 'Sections' });
    expect(tablist).toHaveAttribute('aria-orientation', 'vertical');
    const names = within(tablist)
      .getAllByRole('tab')
      .map((tab) => tab.textContent);
    expect(names).toEqual(TAB_NAMES);
  });

  it('moves between tabs with the arrow keys', async () => {
    renderPage();
    const user = userEvent.setup();

    screen.getByRole('tab', { name: 'Reports' }).focus();
    await user.keyboard('{ArrowDown}');

    expect(screen.getByRole('tab', { name: 'Monitored sites' })).toHaveFocus();
  });

  it('shows the selected tab panel with its title as the page heading', async () => {
    renderPage();
    const user = userEvent.setup();

    expect(screen.getByRole('heading', { level: 1, name: 'Reports' })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Categories' }));

    const panel = screen.getByRole('tabpanel');
    expect(within(panel).getByRole('heading', { level: 1, name: 'Categories' })).toBeVisible();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('does not render the section description inline', async () => {
    renderPage();

    const description = /Time spent on your monitored sites/;
    expect(await screen.findByText(/No time recorded/)).toBeInTheDocument();
    const visible = screen
      .getAllByText(description)
      .filter((node) => !node.className.includes('sr-only'));
    expect(visible).toHaveLength(0);
  });

  it('exposes the description through the labelled info button', () => {
    renderPage();

    const info = screen.getByRole('button', { name: 'About this section' });
    expect(info).toHaveAccessibleDescription(/Time spent on your monitored sites/);
  });

  it('shows the description as a tooltip when the info button is focused', async () => {
    renderPage();
    act(() => screen.getByRole('button', { name: 'About this section' }).focus());

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      /Time spent on your monitored sites/,
    );
  });

  it('titles the sidebar with the extension name and selects reports by default', () => {
    renderPage();

    const sidebar = document.querySelector('[data-slot="sidebar"]') as HTMLElement;
    expect(within(sidebar).getByText('Screen Time')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Reports' })).toHaveAttribute('aria-selected', 'true');
  });

  it('keeps the heading outside the scrolling region of the section', () => {
    renderPage();

    const heading = screen.getByRole('heading', { level: 1, name: 'Reports' });
    const header = heading.closest('header') as HTMLElement;
    expect(header).toHaveClass('sticky', 'top-0');
    const scrollRegion = header.nextElementSibling as HTMLElement;
    expect(scrollRegion).toHaveClass('overflow-auto');
    expect(scrollRegion).not.toContainElement(heading);
  });

  it('does not write the sidebar state to document.cookie', async () => {
    renderPage();
    const user = userEvent.setup();

    await user.click(screen.getByRole('tab', { name: 'Limits' }));

    expect(document.cookie).toBe('');
  });

  describe('on a narrow screen', () => {
    let restoreWidth: () => void;
    beforeEach(() => {
      restoreWidth = useViewportWidth(500);
    });
    afterEach(() => restoreWidth());

    it('hides the sidebar behind a labelled trigger and opens it as a sheet', async () => {
      renderPage();
      const user = userEvent.setup();

      expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Open navigation menu' }));

      const dialog = await screen.findByRole('dialog', { name: 'Navigation menu' });
      expect(within(dialog).getAllByRole('tab')).toHaveLength(TAB_NAMES.length);
    });

    it('closes the sheet after picking a section', async () => {
      renderPage();
      const user = userEvent.setup();

      await user.click(screen.getByRole('button', { name: 'Open navigation menu' }));
      await user.click(await screen.findByRole('tab', { name: 'Data' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 1, name: 'Data' })).toBeInTheDocument();
    });
  });
});
