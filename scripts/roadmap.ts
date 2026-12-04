import { execFileSync } from 'node:child_process';

interface StageIssue {
  number: number;
  title: string;
  state: 'OPEN' | 'CLOSED';
  labels: { name: string }[];
}

const STATUS_BY_LABEL: Record<string, string> = {
  'etapa:especificacao': 'especificação',
  'etapa:implementando': 'em implementação',
  'etapa:aguardando-aprovacao': 'aguardando aprovação',
};

function readStageIssues(): StageIssue[] {
  const output = execFileSync(
    'gh',
    [
      'issue',
      'list',
      '--label',
      'etapa',
      '--state',
      'all',
      '--limit',
      '50',
      '--json',
      'number,title,state,labels',
    ],
    { encoding: 'utf8' },
  );
  return JSON.parse(output) as StageIssue[];
}

// Closed means approved: only the person reviewing closes a stage issue (see AGENTS.md).
function describeStatus(issue: StageIssue): string {
  if (issue.state === 'CLOSED') return 'aprovada';
  const label = issue.labels.map((entry) => entry.name).find((name) => name in STATUS_BY_LABEL);
  return label ? STATUS_BY_LABEL[label] : 'não iniciada';
}

function stageNumber(issue: StageIssue): number {
  const match = /^Etapa (\d+)/.exec(issue.title);
  return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
}

function main(): void {
  const issues = readStageIssues().sort((a, b) => stageNumber(a) - stageNumber(b));
  for (const issue of issues) {
    console.log(`#${issue.number}\t${describeStatus(issue).padEnd(22)}${issue.title}`);
  }
}

main();
