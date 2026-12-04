import type { ReactNode } from 'react';

interface ReportCardHeaderProps {
  id: string;
  title: string;
  /** One line of what the card shows, under the title. */
  subtitle?: string;
  /** Short content at the right of the title, e.g. the period total or a count. */
  aside?: ReactNode;
}

/**
 * Title (and optional subtitle and aside) that opens a card of the Reports tab. The `id` names the
 * card for assistive technology through the section's `aria-labelledby`.
 *
 * @example <ReportCardHeader id="reports-sessions-title" title="Sessions" subtitle="Each continuous stretch on a site" />
 */
export function ReportCardHeader({ id, title, subtitle, aside }: ReportCardHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-2">
      <div className="flex flex-col gap-0.5">
        <h3 id={id} className="text-sm font-semibold">
          {title}
        </h3>
        {subtitle ? <p className="text-muted-foreground text-[11px]">{subtitle}</p> : null}
      </div>
      {aside}
    </div>
  );
}
