import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  /** The call to action under the text, usually the button that creates the first item. */
  children?: ReactNode;
}

/**
 * Bordered placeholder of a list with nothing in it: a round icon, a title, a sentence and the
 * action that fills the list.
 *
 * @example <EmptyState icon={GlobeIcon} title="No sites yet" description="Add one."><Button /></EmptyState>
 */
export function EmptyState({ icon: Icon, title, description, children }: EmptyStateProps) {
  return (
    <div
      data-slot="empty-state"
      className="flex flex-col items-center gap-3 rounded-[10px] border px-6 py-16 text-center"
    >
      <div className="bg-feedback-success-soft text-primary flex size-11 items-center justify-center rounded-full">
        <Icon className="size-5" aria-hidden="true" />
      </div>
      <p className="text-[15px] font-semibold">{title}</p>
      <p className="text-muted-foreground text-[13px]">{description}</p>
      {children}
    </div>
  );
}
