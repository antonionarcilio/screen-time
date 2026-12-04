import type { RangeReport } from './range-report';

const MILLISECONDS_PER_SECOND = 1_000;

interface NamedSeconds {
  name: string;
  seconds: number;
}

const toSeconds = (milliseconds: number) => Math.round(milliseconds / MILLISECONDS_PER_SECOND);

function quoteCsv(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

function listParts(report: RangeReport, uncategorizedLabel: string) {
  return {
    days: report.days.map((entry) => ({
      name: entry.day,
      seconds: toSeconds(entry.totalMilliseconds),
    })),
    sites: report.sites.map((site) => ({
      name: site.displayName,
      seconds: toSeconds(site.totalMilliseconds),
    })),
    categories: report.categories.map((category) => ({
      name: category.name ?? uncategorizedLabel,
      seconds: toSeconds(category.totalMilliseconds),
    })),
  };
}

function csvRows(section: string, entries: readonly NamedSeconds[]): string[] {
  return entries.map((entry) => `${section},${quoteCsv(entry.name)},${entry.seconds}`);
}

/**
 * The report as CSV (`section,name,seconds`): one row per day, per site (by display name) and per
 * category. Hostnames and addresses are never part of it; it is built in the page and goes to a
 * local file.
 *
 * @example reportToCsv(report, 'Uncategorized')
 */
export function reportToCsv(report: RangeReport, uncategorizedLabel: string): string {
  const { days, sites, categories } = listParts(report, uncategorizedLabel);
  return [
    'section,name,seconds',
    ...csvRows('day', days),
    ...csvRows('site', sites),
    ...csvRows('category', categories),
  ].join('\n');
}

/**
 * The same figures as JSON: the range, the total and the lists of days, sites and categories, all
 * in seconds.
 *
 * @example JSON.parse(reportToJson(report, 'Uncategorized')).totalSeconds
 */
export function reportToJson(report: RangeReport, uncategorizedLabel: string): string {
  const { days, sites, categories } = listParts(report, uncategorizedLabel);
  const document = {
    range: report.range,
    totalSeconds: toSeconds(report.totalMilliseconds),
    days: days.map(({ name, seconds }) => ({ day: name, seconds })),
    sites,
    categories,
  };
  return JSON.stringify(document, null, 2);
}
