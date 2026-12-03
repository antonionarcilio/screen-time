import type { PromptBlockBuilder } from '../block-signature';
import { formatMilliseconds, percentOf } from '../prompt-formatting';
import { fillTemplate } from '../prompt-texts';

/**
 * Block 6: how many sessions, how long they last and how many are under a minute. Numbers only,
 * no site. Left out when the switch is off, the sessions report is missing or empty.
 *
 * @example buildSessionsBlock(dataset, options, texts) // 'Sessions: 40 · average 4min · longest 35min · 25% under 1 minute.'
 */
export const buildSessionsBlock: PromptBlockBuilder = ({ sessions }, options, texts) => {
  if (!options.includeSessions || sessions === null || sessions.sessionCount === 0) return null;
  return fillTemplate(texts.sessions, {
    count: sessions.sessionCount,
    average: formatMilliseconds(texts, sessions.averageMilliseconds),
    longest: formatMilliseconds(texts, sessions.longestMilliseconds),
    percent: percentOf(sessions.shortSessionCount, sessions.sessionCount),
  });
};
