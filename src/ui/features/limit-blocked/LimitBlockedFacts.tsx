import { allowanceMilliseconds } from '@/core/limits/limit-usage';
import { translate } from '@/platform/translate';
import { translateDuration } from '@/ui/lib/translate-duration';
import type { BlockingLimit } from './find-blocking-limit';

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="text-lg font-medium">{value}</dd>
    </div>
  );
}

function FactList(props: { blocking: BlockingLimit; name: string; resetDay: string }) {
  const { limit, usageMilliseconds } = props.blocking;
  return (
    <dl className="flex flex-col gap-3">
      <Fact label={translate('limitBlockedLimitLabel')} value={props.name} />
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

// A hard block has no exits, so it says plainly when it ends; a soft one points at its buttons.
function ModeNote({ mode, resetDay }: { mode: BlockingLimit['limit']['mode']; resetDay: string }) {
  if (mode === 'soft') return <p>{translate('limitBlockedSoft')}</p>;
  return <p>{translate('limitBlockedHardReset', [resetDay])}</p>;
}

/** What was reached and what the user can expect: the limit, its figures and when it resets. */
export function LimitBlockedFacts(props: { blocking: BlockingLimit; resetDay: string }) {
  const { limit, targetName } = props.blocking;
  const name = targetName ?? translate('limitsTargetMissing');
  return (
    <>
      <p className="text-lg">{translate('limitBlockedIntro', [name])}</p>
      <FactList {...props} name={name} />
      <ModeNote mode={limit.mode} resetDay={props.resetDay} />
      <p className="text-muted-foreground text-sm">{translate('limitBlockedLateNote')}</p>
    </>
  );
}
