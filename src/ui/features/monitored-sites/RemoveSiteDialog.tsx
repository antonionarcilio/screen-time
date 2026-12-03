import { TriangleAlertIcon } from 'lucide-react';
import { translate } from '@/platform/translate';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { Alert, AlertDescription } from '@/ui/components/ui/alert';
import { Button } from '@/ui/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/ui/dialog';

interface RemoveSiteDialogProps {
  rule: MonitoringRule;
  /** How many limits the removal takes with it. */
  limitCount: number;
  onConfirm: () => void;
  onClose: () => void;
}

function RemoveSiteFooter(props: Pick<RemoveSiteDialogProps, 'onConfirm' | 'onClose'>) {
  return (
    <DialogFooter>
      <Button type="button" variant="outline" onClick={props.onClose}>
        {translate('monitoredSitesCancelButton')}
      </Button>
      <Button type="button" variant="destructive" onClick={props.onConfirm}>
        {translate('limitsRemoveTargetConfirm')}
      </Button>
    </DialogFooter>
  );
}

function RemovalWarning({ rule, limitCount }: Pick<RemoveSiteDialogProps, 'rule' | 'limitCount'>) {
  return (
    <div className="px-6 py-4">
      <Alert tone="danger">
        <TriangleAlertIcon aria-hidden="true" />
        <AlertDescription>
          {translate('limitsRemoveTarget', [rule.displayName, String(limitCount)])}
        </AlertDescription>
      </Alert>
    </div>
  );
}

function RemoveSiteHeader({ rule }: { rule: MonitoringRule }) {
  return (
    <DialogHeader>
      <DialogTitle>{translate('monitoredSitesRemoveDialogTitle', [rule.displayName])}</DialogTitle>
      <DialogDescription>{translate('monitoredSitesRemoveDialogDescription')}</DialogDescription>
    </DialogHeader>
  );
}

/**
 * Asks before removing a site that has limits, warning how many limits go with it. Nothing is
 * removed until the destructive button is pressed.
 *
 * @example <RemoveSiteDialog rule={rule} limitCount={2} onConfirm={remove} onClose={close} />
 */
export function RemoveSiteDialog(props: RemoveSiteDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && props.onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <RemoveSiteHeader rule={props.rule} />
        <RemovalWarning rule={props.rule} limitCount={props.limitCount} />
        <RemoveSiteFooter onConfirm={props.onConfirm} onClose={props.onClose} />
      </DialogContent>
    </Dialog>
  );
}
