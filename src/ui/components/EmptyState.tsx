import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/ui/lib/utils';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  /** Draws the border dashed, as the prototype does for lists the user fills by hand (categories). */
  dashed?: boolean;
  /** The call to action under the text, usually the button that creates the first item. */
  children?: ReactNode;
}

function containerClassName(dashed: boolean): string {
  const layout = 'flex flex-col items-center gap-3 rounded-[10px] border px-6 py-16 text-center';
  return cn(layout, dashed && 'border-dashed');
}

function EmptyStateIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="bg-feedback-success-soft text-primary flex size-11 items-center justify-center rounded-full">
      <Icon className="size-5" aria-hidden="true" />
    </span>
  );
}

/**
 * Bordered placeholder for a list with nothing in it: a round icon, what is missing, why it
 * matters and the action that adds the first item.
 *
 * @example <EmptyState icon={TagIcon} title="No categories" description="..." dashed><Button>Create</Button></EmptyState>
 */
export function EmptyState(props: EmptyStateProps) {
  const { icon, title, description, dashed = false, children } = props;
  return (
    <section data-slot="empty-state" className={containerClassName(dashed)}>
      <EmptyStateIcon icon={icon} />
      <h3 className="text-[15px] font-semibold">{title}</h3>
      <p className="text-muted-foreground text-[13px]">{description}</p>
      {children}
    </section>
  );
}
