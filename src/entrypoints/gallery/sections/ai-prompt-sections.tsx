import { buildPrompt } from '@/core/ai-prompt/build-prompt';
import type { PromptDataset } from '@/core/ai-prompt/prompt-dataset';
import { trailingWeeks } from '@/core/ai-prompt/prompt-periods';
import { addDays } from '@/core/reporting/local-calendar';
import { buildRangeReport, type ReportedInterval } from '@/core/reporting/range-report';
import {
  DEFAULT_AI_PROMPT_OPTIONS,
  toPromptOptions,
  type AiPromptOptions,
} from '@/schemas/ai-prompt-options';
import { AiPromptCardView } from '@/ui/features/reports/AiPromptCardView';
import { readPromptTexts } from '@/ui/features/reports/ai-prompt-texts';
import { GallerySection } from '../GallerySection';

const LAST_DAY = '2026-03-08';
const HOUR = 3_600_000;
const RULES = [
  { id: 'rule-video', hostnamePattern: 'youtube.com', displayName: 'YouTube', categoryId: 'video' },
  { id: 'rule-work', hostnamePattern: 'github.com', displayName: 'GitHub', categoryId: 'work' },
];
const CATEGORIES = [
  { id: 'video', name: 'Vídeo', color: '#d67606' },
  { id: 'work', name: 'Trabalho', color: '#16724e' },
];

// Pure arithmetic over the day offset, so the screenshot is the same on every run.
function intervalsOfWeek(weekIndex: number, firstDay: string): ReportedInterval[] {
  return [0, 1, 2, 3, 4, 5, 6].flatMap((offset) => {
    const midnight = Date.parse(`${addDays(firstDay, offset)}T00:00:00Z`);
    const hours = 1 + ((offset + weekIndex) % 4);
    return [
      {
        hostname: 'youtube.com',
        startedAt: midnight + 9 * HOUR,
        endedAt: midnight + (9 + hours) * HOUR,
      },
      { hostname: 'github.com', startedAt: midnight + 14 * HOUR, endedAt: midnight + 15.5 * HOUR },
    ];
  });
}

function buildWeeklyReports() {
  return trailingWeeks(LAST_DAY, 4).map((range, index) =>
    buildRangeReport({
      intervals: intervalsOfWeek(index, range.firstDay),
      rules: RULES,
      categories: CATEGORIES,
      range,
      timeZone: 'UTC',
    }),
  );
}

function buildDataset(): PromptDataset {
  const weeklyReports = buildWeeklyReports();
  const report = weeklyReports[3]!;
  return {
    report,
    previousReport: weeklyReports[2]!,
    weeklyReports,
    sessions: null,
    limitAdherence: null,
  };
}

function renderCard(options: AiPromptOptions, withData: boolean) {
  const dataset = buildDataset();
  const prompt = withData
    ? buildPrompt(dataset, toPromptOptions(options, 'week'), readPromptTexts())
    : null;
  const availability = { history: withData, sessions: false, limits: false };
  return (
    <AiPromptCardView
      options={options}
      availability={availability}
      prompt={prompt}
      onChange={() => undefined}
      onCopy={() => undefined}
      onExport={() => undefined}
    />
  );
}

// The card by props, so both states get a baseline whatever the seeded Reports tab shows.
export function AiPromptCardSection() {
  const chosen = {
    ...DEFAULT_AI_PROMPT_OPTIONS,
    context: 'Sou designer. Uso o YouTube para tutoriais.',
  };
  return (
    <GallerySection identifier="ai-prompt-card" title="AI analysis card (with data)">
      <div className="w-full">{renderCard({ ...chosen, includeSiteNames: true }, true)}</div>
    </GallerySection>
  );
}

export function AiPromptCardNoDataSection() {
  return (
    <GallerySection identifier="ai-prompt-card-no-data" title="AI analysis card (no data)">
      <div className="w-full">{renderCard(DEFAULT_AI_PROMPT_OPTIONS, false)}</div>
    </GallerySection>
  );
}
