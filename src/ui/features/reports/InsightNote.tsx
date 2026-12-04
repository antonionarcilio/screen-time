import type { ReactNode } from 'react';

interface InsightNoteProps {
  text: string;
  /** A link or button under the sentence, such as "Categorize sites". */
  action?: ReactNode;
}

/**
 * The muted sentence at the bottom of a card that says what the numbers above mean.
 *
 * @example <InsightNote text="The 3 largest sites hold 56% of the time." />
 */
export function InsightNote({ text, action }: InsightNoteProps) {
  return (
    <div data-slot="insight-note" className="bg-muted flex flex-col gap-1.5 rounded-md p-3">
      <p className="text-xs font-medium">{text}</p>
      {action}
    </div>
  );
}
