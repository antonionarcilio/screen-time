import type { RangeReport } from '@/core/reporting/range-report';
import type { ReportRange } from '@/core/reporting/report-range';
import { reportToCsv, reportToJson } from '@/core/reporting/report-export';
import { translate } from '@/platform/translate';
import { downloadTextFile } from '@/ui/lib/download-text-file';

/**
 * Saves the figures of the report the tab shows as a local CSV or JSON file, named after the
 * range. Nothing leaves the page: the file is built in memory and handed to the browser download.
 *
 * @example exportReport(report, { firstDay: '2026-03-09', lastDay: '2026-03-15' }, 'csv')
 */
export function exportReport(
  report: RangeReport,
  range: ReportRange,
  format: 'csv' | 'json',
): void {
  const uncategorizedLabel = translate('categoryUncategorized');
  const fileName = `screen-time-report-${range.firstDay}-${range.lastDay}.${format}`;
  if (format === 'csv') {
    downloadTextFile(fileName, reportToCsv(report, uncategorizedLabel), 'text/csv');
    return;
  }
  downloadTextFile(fileName, reportToJson(report, uncategorizedLabel), 'application/json');
}
