import { useState } from 'react';
import type { RangeReport } from '@/core/reporting/range-report';
import { translate } from '@/platform/translate';
import { ChoiceButton } from './ChoiceButton';
import { TotalsBarChart, type TotalsRow } from './TotalsBarChart';
import { toCategoryRows, toSiteRows } from './totals-rows';

type Grouping = 'site' | 'category';

const GROUPINGS: { grouping: Grouping; buttonMessage: string }[] = [
  { grouping: 'site', buttonMessage: 'reportsGroupBySite' },
  { grouping: 'category', buttonMessage: 'reportsGroupByCategory' },
];

const TITLE_MESSAGE: Record<Grouping, string> = {
  site: 'reportsTableTitle',
  category: 'reportsCategoriesTitle',
};

const LABEL_HEADER_MESSAGE: Record<Grouping, string> = {
  site: 'reportsColumnSite',
  category: 'reportsColumnCategory',
};

function GroupingToggle(props: { grouping: Grouping; onChange: (next: Grouping) => void }) {
  return (
    <div role="group" aria-label={translate('reportsGroupingLabel')} className="flex gap-2">
      {GROUPINGS.map((option) => (
        <ChoiceButton
          key={option.grouping}
          pressed={props.grouping === option.grouping}
          label={translate(option.buttonMessage)}
          onClick={() => props.onChange(option.grouping)}
        />
      ))}
    </div>
  );
}

function rowsOf(report: RangeReport, grouping: Grouping): TotalsRow[] {
  return grouping === 'site' ? toSiteRows(report.sites) : toCategoryRows(report.categories);
}

function GroupingHeader(props: { grouping: Grouping; onChange: (next: Grouping) => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 id="reports-time-title" className="font-medium">
        {translate(TITLE_MESSAGE[props.grouping])}
      </h3>
      <GroupingToggle grouping={props.grouping} onChange={props.onChange} />
    </div>
  );
}

/**
 * Time bars grouped by site or by category, switched with a toggle (by site first). The choice
 * is view state only, so it lives here and resets with the page.
 */
export function TimeGroupingSection({ report }: { report: RangeReport }) {
  const [grouping, setGrouping] = useState<Grouping>('site');
  return (
    <section className="flex flex-col gap-3" aria-labelledby="reports-time-title">
      <GroupingHeader grouping={grouping} onChange={setGrouping} />
      <TotalsBarChart
        rows={rowsOf(report, grouping)}
        totalMilliseconds={report.totalMilliseconds}
        accessibleName={translate(TITLE_MESSAGE[grouping])}
        labelHeader={translate(LABEL_HEADER_MESSAGE[grouping])}
      />
    </section>
  );
}
