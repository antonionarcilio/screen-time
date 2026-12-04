import { useState } from 'react';
import { TriangleAlertIcon } from 'lucide-react';
import { translate } from '@/platform/translate';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { Alert, AlertDescription } from '@/ui/components/ui/alert';
import { Button } from '@/ui/components/ui/button';
import { Checkbox } from '@/ui/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/ui/dialog';
import { Label } from '@/ui/components/ui/label';
import { PROTOTYPE_BUTTON_CLASS_NAME } from './field-classes';

interface RemoveSiteDialogProps {
  rule: MonitoringRule;
  /** `keepHistory` is the state of the "Keep history in reports" checkbox. */
  onConfirm: (options: { keepHistory: boolean }) => void;
  onClose: () => void;
}

function RemoveSiteFooter(props: { onConfirm: () => void; onClose: () => void }) {
  const className = PROTOTYPE_BUTTON_CLASS_NAME;
  return (
    <DialogFooter>
      <Button type="button" variant="outline" className={className} onClick={props.onClose}>
        {translate('monitoredSitesCancelButton')}
      </Button>
      <Button type="button" variant="destructive" className={className} onClick={props.onConfirm}>
        {translate('monitoredSitesRemoveSiteButton')}
      </Button>
    </DialogFooter>
  );
}

function RemovalWarning({ keepHistory }: { keepHistory: boolean }) {
  const messageName = keepHistory
    ? 'monitoredSitesRemoveWarningKeepingHistory'
    : 'monitoredSitesRemoveWarningWithHistory';
  return (
    <Alert tone="danger">
      <TriangleAlertIcon aria-hidden="true" />
      <AlertDescription>{translate(messageName)}</AlertDescription>
    </Alert>
  );
}

function KeepHistoryCheckbox(props: { keepHistory: boolean; onChange: (keep: boolean) => void }) {
  return (
    <div className="flex items-center gap-2">
      <Checkbox
        id="keep-site-history"
        checked={props.keepHistory}
        onCheckedChange={(checked) => props.onChange(checked === true)}
      />
      <Label htmlFor="keep-site-history" className="text-[13px] font-normal">
        {translate('monitoredSitesKeepHistoryLabel')}
      </Label>
    </div>
  );
}

function RemoveSiteHeader({ rule }: { rule: MonitoringRule }) {
  return (
    <DialogHeader>
      <DialogTitle>
        {translate('monitoredSitesRemoveDialogTitle', [rule.hostnamePattern])}
      </DialogTitle>
      <DialogDescription>{translate('monitoredSitesRemoveDialogDescription')}</DialogDescription>
    </DialogHeader>
  );
}

/**
 * Asks before removing a site. The warning follows the "Keep history in reports" checkbox, which
 * starts checked: removing the site alone leaves its recorded time in the reports, and clearing
 * the box also deletes that history. Nothing is removed until the destructive button is pressed.
 *
 * @example <RemoveSiteDialog rule={rule} onConfirm={({ keepHistory }) => remove(rule, keepHistory)} onClose={close} />
 */
export function RemoveSiteDialog(props: RemoveSiteDialogProps) {
  const [keepHistory, setKeepHistory] = useState(true);
  return (
    <Dialog open onOpenChange={(open) => !open && props.onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <RemoveSiteHeader rule={props.rule} />
        <div className="flex flex-col gap-4 px-6 py-4">
          <RemovalWarning keepHistory={keepHistory} />
          <KeepHistoryCheckbox keepHistory={keepHistory} onChange={setKeepHistory} />
        </div>
        <RemoveSiteFooter
          onConfirm={() => props.onConfirm({ keepHistory })}
          onClose={props.onClose}
        />
      </DialogContent>
    </Dialog>
  );
}
