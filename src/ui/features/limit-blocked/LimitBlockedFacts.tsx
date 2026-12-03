import { allowanceMilliseconds } from '@/core/limits/limit-usage';
import { translate } from '@/platform/translate';
import { translateDuration } from '@/ui/lib/translate-duration';
import { Progress } from '@/ui/components/ui/progress';
import type { BlockingLimit } from './find-blocking-limit';

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="text-sm font-medium">{value}</dd>
    </div>
  );
}

// The page must say whether the site or its category ran out, so the limit's value names the kind.
function limitValue(blocking: BlockingLimit, name: string): string {
  return blocking.limit.target.kind === 'category'
    ? translate('limitBlockedCategoryValue', [name])
    : name;
}

function FactList(props: { blocking: BlockingLimit; limitText: string; resetDay: string }) {
  const { limit, usageMilliseconds } = props.blocking;
  return (
    <dl className="border-border flex w-full flex-col gap-2 border-y py-3">
      <Fact label={translate('limitBlockedLimitLabel')} value={props.limitText} />
      <Fact
        label={translate('limitBlockedAllowanceLabel')}
        value={translateDuration(allowanceMilliseconds(limit))}
      />
      <Fact
        label={translate('limitBlockedUsageLabel')}
        value={translateDuration(usageMilliseconds)}
      />
      <Fact
        label={translate('limitBlockedResetLabel')}
        value={translate('limitBlockedResetValue', [props.resetDay])}
      />
    </dl>
  );
}

// Capped at 100: usage can run past the allowance before the block takes effect.
function usagePercent(blocking: BlockingLimit): number {
  const allowance = allowanceMilliseconds(blocking.limit);
  return Math.min(100, Math.round((blocking.usageMilliseconds / allowance) * 100));
}

function introMessageName(limit: BlockingLimit['limit']): string {
  return limit.target.kind === 'category' ? 'limitBlockedCategoryIntro' : 'limitBlockedIntro';
}

// A hard block has no exits, so it says plainly when it ends; a soft one points at its buttons.
function ModeNote({ mode, resetDay }: { mode: BlockingLimit['limit']['mode']; resetDay: string }) {
  if (mode === 'soft')
    return (
      <p className="text-muted-foreground text-center text-sm">{translate('limitBlockedSoft')}</p>
    );
  return (
    <p className="text-muted-foreground text-center text-sm">
      {translate('limitBlockedHardReset', [resetDay])}
    </p>
  );
}

/** What was reached and what the user can expect: the limit, its figures and when it resets. */
export function LimitBlockedFacts(props: { blocking: BlockingLimit; resetDay: string }) {
  const { limit, targetName } = props.blocking;
  const name = targetName ?? translate('limitsTargetMissing');
  return (
    <>
      <p className="text-muted-foreground text-center text-sm leading-normal">
        {translate(introMessageName(limit), [name])}
      </p>
      <Progress
        value={usagePercent(props.blocking)}
        aria-label={translate('limitBlockedUsageLabel')}
      />
      <FactList {...props} limitText={limitValue(props.blocking, name)} />
      <ModeNote mode={limit.mode} resetDay={props.resetDay} />
      <p className="text-muted-foreground text-center text-xs">
        {translate('limitBlockedLateNote')}
      </p>
    </>
  );
}
