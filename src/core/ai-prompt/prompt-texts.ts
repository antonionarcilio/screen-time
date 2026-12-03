import type { DurationUnits } from '../reporting/format-duration';
import type { LocalDayKey } from '../reporting/local-calendar';
import type { PromptGoal } from './prompt-options';

/**
 * The sentences of one language. The core has no access to `public/_locales`, so the caller
 * resolves them and passes them in. Templates mark values with `{name}`.
 */
export interface PromptTexts {
  durationUnits: DurationUnits;
  /** Index 0 is Sunday, as in `weekdayOf`. */
  weekdayNames: readonly string[];
  /** Short local-day format of the language, e.g. "09/03". */
  formatDay: (day: LocalDayKey) => string;
  uncategorized: string;
  /** {start} {end} */
  instructionWeek: string;
  /** {start} {end} */
  instructionPeriod: string;
  /** {text} */
  context: string;
  weekDataTitle: string;
  /** {total} {categories} */
  weekDataTotal: string;
  /** {name} {duration} {percent} */
  weekDataCategory: string;
  /** {heavyDay} {heavyDuration} {lightDay} {lightDuration} */
  weekDataExtremes: string;
  /** {label} {previousTotal} {delta} {categoryDeltas} */
  comparison: string;
  comparisonLabelWeek: string;
  comparisonLabelPeriod: string;
  /** {name} {delta} */
  comparisonCategory: string;
  /** {totals} {weekday} {duration} */
  history: string;
  historyCurrentSuffix: string;
  /** {count} {average} {longest} {percent} */
  sessions: string;
  /** {within} {total} {percent} {summary} */
  limits: string;
  /** {days} {periodDays} {time} {extra} */
  limitExhaustedOne: string;
  /** {count} {days} {periodDays} {time} {extra} */
  limitExhaustedMany: string;
  /** {target} {days} {periodDays} {time} {extra} */
  limitExhaustedNamed: string;
  /** {sites} */
  siteNames: string;
  /** {name} {duration} */
  siteName: string;
  goals: Record<PromptGoal, string>;
  responseFormat: string;
}

/**
 * Replaces each `{name}` in a template with its value; an unknown name is a bug in the texts,
 * so it throws instead of leaving a stray placeholder in what the user pastes.
 *
 * @example fillTemplate('Total: {total}', { total: '2h' }) // 'Total: 2h'
 */
export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
    const value = values[name];
    if (value === undefined) {
      throw new Error(
        `Unknown placeholder ${placeholder} in prompt template ${JSON.stringify(template)}: expected one of ${Object.keys(values).join(', ')}`,
      );
    }
    return String(value);
  });
}
