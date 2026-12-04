import type { LucideIcon } from 'lucide-react';
import { cn } from '@/ui/lib/utils';

export type DeltaTone = 'success' | 'neutral';

const TONE_CLASSES: Record<DeltaTone, string> = {
  success: 'bg-feedback-success-soft text-feedback-success',
  neutral: 'bg-muted text-muted-foreground',
};

interface DeltaBadgeProps {
  icon: LucideIcon;
  tone: DeltaTone;
  text: string;
}

/**
 * The small pill under a summary figure: an 11px icon and one line, green for a change worth
 * noticing and muted for a plain fact.
 *
 * @example <DeltaBadge icon={ArrowUpRightIcon} tone="success" text="+12% vs yesterday" />
 */
export function DeltaBadge({ icon: Icon, tone, text }: DeltaBadgeProps) {
  return (
    <span
      data-slot="delta-badge"
      className={cn(
        'inline-flex items-center gap-1 self-start rounded-sm px-2 py-0.5 text-[11px] leading-3.5 font-medium',
        TONE_CLASSES[tone],
      )}
    >
      <Icon aria-hidden="true" className="size-[11px]" />
      {text}
    </span>
  );
}
