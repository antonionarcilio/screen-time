import type { ReactNode } from 'react';
import { cn } from '@/ui/lib/utils';

interface DataCardProps {
  title: string;
  description?: string;
  /** The danger zone is tinted and bordered red, as the prototype paints it. */
  danger?: boolean;
  children: ReactNode;
}

/** One titled block of the Data tab; the three tools share this frame. */
export function DataCard({ title, description, danger = false, children }: DataCardProps) {
  const frame = 'flex flex-col gap-3 rounded-lg border p-5';
  const tone = danger ? 'bg-feedback-danger-surface border-destructive' : 'bg-background';
  return (
    <section data-slot="data-card" className={cn(frame, tone)}>
      <h3 className={cn('text-base font-semibold tracking-tight', danger && 'text-destructive')}>
        {title}
      </h3>
      {description ? <p className="text-muted-foreground text-sm">{description}</p> : null}
      {children}
    </section>
  );
}

/** A result the user should hear about politely (assistive technology announces `status`). */
export function StatusMessage({ text }: { text: string }) {
  return (
    <p role="status" className="text-muted-foreground text-sm">
      {text}
    </p>
  );
}
