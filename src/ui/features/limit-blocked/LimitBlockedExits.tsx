import { translate } from '@/platform/translate';
import type { LimitOverrideKind } from '@/schemas/limit-override';
import { Button } from '@/ui/components/ui/button';

interface LimitBlockedExitsProps {
  extraMinutes: number;
  disabled: boolean;
  onChoose: (kind: LimitOverrideKind) => void;
}

/**
 * The two exits of a soft block, as real buttons (focusable and operable with Enter and Space).
 * A hard block never renders this component: it has no exits.
 */
export function LimitBlockedExits(props: LimitBlockedExitsProps) {
  return (
    <div
      role="group"
      aria-label={translate('limitBlockedExitsLabel')}
      className="flex flex-wrap justify-center gap-2.5"
    >
      <Button disabled={props.disabled} onClick={() => props.onChoose('extra-minutes')}>
        {translate('limitBlockedMoreMinutes', [String(props.extraMinutes)])}
      </Button>
      <Button
        variant="secondary"
        disabled={props.disabled}
        onClick={() => props.onChoose('ignore-for-today')}
      >
        {translate('limitBlockedIgnoreToday')}
      </Button>
    </div>
  );
}
