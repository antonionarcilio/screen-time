import type { ReactNode } from 'react';
import { cn } from '@/ui/lib/utils';

interface ReportCardProps {
  /** The id of the heading inside, so the section is named by it. */
  labelledBy: string;
  className?: string;
  children: ReactNode;
}

/**
 * The bordered, padded surface every card of the Reports tab sits on (10px radius, 20px padding).
 *
 * @example <ReportCard labelledBy="reports-sessions-title">...</ReportCard>
 */
export function ReportCard({ labelledBy, className, children }: ReportCardProps) {
  return (
    <section
      aria-labelledby={labelledBy}
      className={cn('bg-card flex min-w-0 flex-col gap-4 rounded-[10px] border p-5', className)}
    >
      {children}
    </section>
  );
}
