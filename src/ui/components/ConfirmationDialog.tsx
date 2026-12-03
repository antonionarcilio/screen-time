import type { ReactNode } from 'react';
import { Button } from '@/ui/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/ui/dialog';

interface ConfirmationDialogProps {
  title: string;
  confirmLabel: string;
  cancelLabel: string;
  /** A destructive confirmation is painted red; the others use the primary button. */
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  /** What the user must read or choose before confirming (a warning, a choice). */
  children?: ReactNode;
}

/**
 * Modal question with a confirm and a cancel button. It is open while it is rendered: the parent
 * renders it when the question is pending and stops rendering it on confirm or cancel (Escape, the
 * close button and a click outside all cancel).
 *
 * @example <ConfirmationDialog title="Delete?" confirmLabel="Yes" cancelLabel="Cancel" onConfirm={run} onCancel={close} />
 */
export function ConfirmationDialog(props: ConfirmationDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && props.onCancel()}>
      <DialogContent className="sm:max-w-[480px]" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{props.title}</DialogTitle>
        </DialogHeader>
        {props.children && <div className="flex flex-col gap-3 px-6 py-4">{props.children}</div>}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{props.cancelLabel}</Button>
          </DialogClose>
          <Button variant={props.destructive ? 'destructive' : 'default'} onClick={props.onConfirm}>
            {props.confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
