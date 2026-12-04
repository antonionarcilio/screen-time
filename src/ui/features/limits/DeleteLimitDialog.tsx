import { HourglassIcon } from 'lucide-react';
import { translate } from '@/platform/translate';
import type { LimitTarget } from '@/schemas/limit';
import { DialogFrame } from '@/ui/components/DialogFrame';
import { Alert, AlertDescription } from '@/ui/components/ui/alert';
import { Button } from '@/ui/components/ui/button';
import { DialogClose, DialogFooter } from '@/ui/components/ui/dialog';

interface DeleteLimitDialogProps {
  /** Display name of the site or category the limit applies to. */
  targetName: string;
  /** A site limit and a category limit word the consequence differently. */
  targetKind: LimitTarget['kind'];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

function ConsequenceNotice({ targetKind }: { targetKind: LimitTarget['kind'] }) {
  return (
    <div className="px-6 py-4">
      <Alert tone="warning" role="note">
        <HourglassIcon aria-hidden="true" />
        <AlertDescription>
          {translate(targetKind === 'rule' ? 'limitsDeleteNotice' : 'limitsDeleteNoticeCategory')}
        </AlertDescription>
      </Alert>
    </div>
  );
}

function DeleteButtons({ onConfirm }: { onConfirm: () => void }) {
  return (
    <DialogFooter>
      <DialogClose asChild>
        <Button variant="outline">{translate('limitsCancelButton')}</Button>
      </DialogClose>
      <Button variant="destructive" onClick={onConfirm}>
        {translate('limitsDeleteConfirm')}
      </Button>
    </DialogFooter>
  );
}

function descriptionMessageName(targetKind: LimitTarget['kind']): string {
  return targetKind === 'rule'
    ? 'limitsDeleteDialogDescription'
    : 'limitsDeleteDialogDescriptionCategory';
}

/**
 * Asks before a limit is removed; nothing is deleted until the destructive button is pressed.
 *
 * @example <DeleteLimitDialog targetName="YouTube" targetKind="rule" open={open} onOpenChange={setOpen} onConfirm={remove} />
 */
export function DeleteLimitDialog(props: DeleteLimitDialogProps) {
  return (
    <DialogFrame
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={translate('limitsDeleteDialogTitle', [props.targetName])}
      description={translate(descriptionMessageName(props.targetKind))}
    >
      <ConsequenceNotice targetKind={props.targetKind} />
      <DeleteButtons onConfirm={props.onConfirm} />
    </DialogFrame>
  );
}
