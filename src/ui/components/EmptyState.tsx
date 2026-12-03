import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  /** The call to action, usually a button. */
  children?: ReactNode;
}

/**
 * Dashed placeholder for a list with nothing in it: an icon, what is missing, why it matters and
 * the way to add the first item.
 *
 * @example <EmptyState icon={TagIcon} title="No categories" description="..."><Button>Create</Button></EmptyState>
 */
export function EmptyState({ icon: Icon, title, description, children }: EmptyStateProps) {
  return (
    <section
      data-slot="empty-state"
      className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-16 text-center"
    >
      <span className="bg-feedback-success-soft text-primary flex size-11 items-center justify-center rounded-full">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <h3 className="text-[15px] font-semibold">{title}</h3>
      <p className="text-muted-foreground text-[13px]">{description}</p>
      {children}
    </section>
  );
}
