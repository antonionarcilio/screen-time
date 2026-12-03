import type { ReactNode } from 'react';

interface SectionCardProps {
  title: string;
  description?: string;
  children?: ReactNode;
}

/**
 * Bordered card with a title, an optional description and a body; the container of one group of
 * settings or data in the options pages.
 *
 * @example <SectionCard title="Limits" description="Daily time per site">...</SectionCard>
 */
export function SectionCard({ title, description, children }: SectionCardProps) {
  return (
    <section
      data-slot="section-card"
      className="bg-background text-foreground flex flex-col rounded-lg border"
    >
      <header className="flex flex-col gap-0.5 px-5 pt-[18px] pb-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        {description ? (
          <p data-testid="section-card-description" className="text-muted-foreground text-xs">
            {description}
          </p>
        ) : null}
      </header>
      <div className="px-5 pb-1.5">{children}</div>
    </section>
  );
}
