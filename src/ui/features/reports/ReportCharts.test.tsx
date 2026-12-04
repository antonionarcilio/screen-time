import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach } from 'vitest';
import { buildRangeReport, type RangeReport } from '@/core/reporting/range-report';
import { installEnglishTranslations } from '@/testing/install-translations';
import { stubResizeObserver } from '@/testing/stub-resize-observer';
import { ReportCharts } from './ReportCharts';

const at = (hour: number, minute = 0) => Date.UTC(2026, 2, 15, hour + 3, minute);
const range = { firstDay: '2026-03-14', lastDay: '2026-03-15' };
const categories = [
  { id: 'cat-social', name: 'Social', color: '#111111' },
  { id: 'cat-news', name: 'News', color: '#222222' },
];
const rules = [
  {
    id: 'rule-fb',
    hostnamePattern: 'facebook.com',
    displayName: 'Facebook',
    categoryId: 'cat-social',
  },
  {
    id: 'rule-news',
    hostnamePattern: 'news.com',
    displayName: 'News site',
    categoryId: 'cat-news',
  },
];

function reportOf(hostnames: string[]) {
  const intervals = hostnames.map((hostname, index) => ({
    hostname,
    startedAt: at(8 + index),
    endedAt: at(8 + index, 30),
  }));
  return buildRangeReport({ intervals, rules, categories, range, timeZone: 'America/Sao_Paulo' });
}

const everySite = ['facebook.com', 'news.com', 'youtube.com'];
const categoryCard = () => screen.getByRole('region', { name: 'Categories' });
const siteCard = () => screen.getByRole('region', { name: 'Share' });
const dailyCard = () => screen.getByRole('region', { name: 'Usage per day' });
const pressedState = (element: HTMLElement) => element.getAttribute('aria-pressed');
const isDimmedElement = (element: HTMLElement) => element.className.includes('opacity-40');

beforeEach(() => {
  installEnglishTranslations();
  stubResizeObserver();
});

const base = (report: RangeReport) => ({
  report,
  categories: [],
  today: '2026-03-15',
  endsToday: true,
});

describe('ReportCharts category selection', () => {
  it('dims the other categories in the list and the legend, and clears on a second click', async () => {
    const user = userEvent.setup();
    render(<ReportCharts {...base(reportOf(everySite))} />);
    const listSocial = within(categoryCard()).getByRole('button', { name: /^Social/ });
    const listNews = within(categoryCard()).getByRole('button', { name: /^News/ });
    const legendNews = within(dailyCard()).getByRole('button', { name: 'News' });

    await user.click(listSocial);
    expect(pressedState(listSocial)).toBe('true');
    expect(isDimmedElement(listNews)).toBe(true);
    expect(isDimmedElement(legendNews)).toBe(true);
    expect(isDimmedElement(listSocial)).toBe(false);

    await user.click(listSocial);
    expect(pressedState(listSocial)).toBe('false');
    expect(isDimmedElement(listNews)).toBe(false);
    expect(isDimmedElement(legendNews)).toBe(false);
  });

  it('selects from the legend and shares the selection with the list', async () => {
    const user = userEvent.setup();
    render(<ReportCharts {...base(reportOf(everySite))} />);
    await user.click(within(dailyCard()).getByRole('button', { name: 'News' }));
    expect(pressedState(within(categoryCard()).getByRole('button', { name: /^News/ }))).toBe(
      'true',
    );
    expect(
      isDimmedElement(within(categoryCard()).getByRole('button', { name: /^Uncategorized/ })),
    ).toBe(true);
  });

  it('offers a clear control while a category is selected', async () => {
    const user = userEvent.setup();
    render(<ReportCharts {...base(reportOf(everySite))} />);
    expect(
      within(categoryCard()).queryByRole('button', { name: 'Show all' }),
    ).not.toBeInTheDocument();
    await user.click(within(categoryCard()).getByRole('button', { name: /^Social/ }));
    await user.click(within(categoryCard()).getByRole('button', { name: 'Show all' }));
    expect(pressedState(within(categoryCard()).getByRole('button', { name: /^Social/ }))).toBe(
      'false',
    );
  });

  it('drops the selection when its category leaves the data', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<ReportCharts {...base(reportOf(everySite))} />);
    await user.click(within(categoryCard()).getByRole('button', { name: /^Social/ }));
    rerender(<ReportCharts {...base(reportOf(['news.com', 'youtube.com']))} />);
    const news = within(categoryCard()).getByRole('button', { name: /^News/ });
    expect(pressedState(news)).toBe('false');
    expect(isDimmedElement(news)).toBe(false);
  });

  it('does not touch the site selection', async () => {
    const user = userEvent.setup();
    render(<ReportCharts {...base(reportOf(everySite))} />);
    await user.click(within(categoryCard()).getByRole('button', { name: /^Social/ }));
    const siteButtons = within(siteCard()).getAllByRole('button');
    expect(siteButtons.every((button) => !isDimmedElement(button))).toBe(true);
  });
});

describe('ReportCharts site selection', () => {
  it('dims the other sites in the pie legend and clears with a second click or the clear control', async () => {
    const user = userEvent.setup();
    render(<ReportCharts {...base(reportOf(everySite))} />);
    const facebook = within(siteCard()).getByRole('button', { name: /^Facebook/ });
    const youtube = within(siteCard()).getByRole('button', { name: /^youtube.com/ });

    await user.click(facebook);
    expect(pressedState(facebook)).toBe('true');
    expect(isDimmedElement(youtube)).toBe(true);

    await user.click(facebook);
    expect(isDimmedElement(youtube)).toBe(false);

    await user.click(youtube);
    await user.click(within(siteCard()).getByRole('button', { name: 'Show all' }));
    expect(pressedState(youtube)).toBe('false');
  });

  it('keeps the folded "Other" slice out of the selection', () => {
    const hostnames = Array.from({ length: 8 }, (_, index) => `site${index}.com`);
    render(<ReportCharts {...base(reportOf(hostnames))} />);
    expect(within(siteCard()).getByText('Other')).toBeInTheDocument();
    expect(within(siteCard()).queryByRole('button', { name: /^Other/ })).not.toBeInTheDocument();
  });

  it('drops the selection when the site leaves the data', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<ReportCharts {...base(reportOf(everySite))} />);
    await user.click(within(siteCard()).getByRole('button', { name: /^Facebook/ }));
    rerender(<ReportCharts {...base(reportOf(['youtube.com']))} />);
    const youtube = within(siteCard()).getByRole('button', { name: /^youtube.com/ });
    expect(isDimmedElement(youtube)).toBe(false);
  });
});
