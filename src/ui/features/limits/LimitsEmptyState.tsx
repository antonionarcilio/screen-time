import { useState } from 'react';
import { HourglassIcon } from 'lucide-react';
import { translate } from '@/platform/translate';
import { EmptyState } from '@/ui/components/EmptyState';
import { Button } from '@/ui/components/ui/button';
import { NewLimitDialog } from './LimitDialogs';
import type { LimitFormOptions } from './use-limit-form';

type LimitsEmptyStateProps = Pick<LimitFormOptions, 'limits' | 'rules' | 'categories'>;

/** Shown when no site or category exists yet, so there is nothing a limit could apply to. */
export function NoTargetsEmptyState() {
  return (
    <EmptyState
      icon={HourglassIcon}
      dashed
      title={translate('limitsNoTargetsTitle')}
      description={translate('limitsNoTargets')}
    />
  );
}

/**
 * Shown while no limit exists: what a limit is and the button that opens the dialog to create
 * the first one.
 *
 * @example <LimitsEmptyState limits={[]} rules={rules} categories={categories} />
 */
export function LimitsEmptyState(props: LimitsEmptyStateProps) {
  const [creating, setCreating] = useState(false);
  return (
    <EmptyState
      icon={HourglassIcon}
      dashed
      title={translate('limitsEmptyTitle')}
      description={translate('limitsEmptyDescription')}
    >
      <Button className="text-[13px]" onClick={() => setCreating(true)}>
        {translate('limitsCreateButton')}
      </Button>
      <NewLimitDialog open={creating} onOpenChange={setCreating} {...props} />
    </EmptyState>
  );
}
