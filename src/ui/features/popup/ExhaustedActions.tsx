import type { ActiveSiteLimit } from '@/core/active-site/active-site-limit';
import { translate } from '@/platform/translate';
import { Button } from '@/ui/components/ui/button';
import type { PopupActions } from './popup-actions';

interface ExhaustedActionsProps {
  limit: ActiveSiteLimit;
  actions: PopupActions;
}

function OverrideButtons({ limit, actions }: ExhaustedActionsProps) {
  const extraMinutes = String(limit.extraMinutes);
  return (
    <div className="flex gap-2">
      <Button
        className="h-[34px] flex-1"
        onClick={() => void actions.grantExtraMinutes(limit.limitId)}
      >
        {translate('popupOverrideMoreMinutes', [extraMinutes])}
      </Button>
      <Button
        variant="outline"
        className="h-[34px] flex-1"
        onClick={() => void actions.ignoreForToday(limit.limitId)}
      >
        {translate('popupOverrideIgnoreToday')}
      </Button>
    </div>
  );
}

/**
 * The two Overrides of an exhausted soft limit: the limit's own extra minutes, or ignoring the
 * limit until midnight. The same two decisions the Limit block page offers.
 */
export function ExhaustedActions(props: ExhaustedActionsProps) {
  return (
    <>
      <OverrideButtons {...props} />
      <p className="text-muted-foreground text-[11px] leading-tight">
        {translate('popupSoftExhaustedNote')}
      </p>
    </>
  );
}
