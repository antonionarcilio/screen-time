import { TriangleAlertIcon } from 'lucide-react';
import { translate } from '@/platform/translate';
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

interface ExcludeSiteDialogProps {
  hostname: string;
  onConfirm: () => void;
  onClose: () => void;
}

function ExcludeSiteFooter({ onConfirm, onClose }: Omit<ExcludeSiteDialogProps, 'hostname'>) {
  return (
    <DialogFooter>
      <Button type="button" variant="outline" onClick={onClose}>
        {translate('dataCancelButton')}
      </Button>
      <Button type="button" variant="destructive" onClick={onConfirm}>
        {translate('discoverExcludeConfirm')}
      </Button>
    </DialogFooter>
  );
}

function ExcludeSiteWarning({ hostname }: { hostname: string }) {
  return (
    <div className="px-6 py-4">
      <Alert role="group" tone="danger">
        <TriangleAlertIcon aria-hidden="true" />
        <AlertDescription>{translate('discoverExcludeQuestion', [hostname])}</AlertDescription>
      </Alert>
    </div>
  );
}

function ExcludeSiteHeader({ hostname }: { hostname: string }) {
  return (
    <DialogHeader>
      <DialogTitle>{translate('discoverExcludeAction', [hostname])}</DialogTitle>
      <DialogDescription className="sr-only">
        {translate('discoverExcludeQuestion', [hostname])}
      </DialogDescription>
    </DialogHeader>
  );
}

/**
 * Asks before excluding an observed site: the question says what will be deleted, and nothing
 * happens until the destructive button is pressed.
 *
 * @example <ExcludeSiteDialog hostname="reddit.com" onConfirm={exclude} onClose={close} />
 */
export function ExcludeSiteDialog({ hostname, onConfirm, onClose }: ExcludeSiteDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <ExcludeSiteHeader hostname={hostname} />
        <ExcludeSiteWarning hostname={hostname} />
        <ExcludeSiteFooter onConfirm={onConfirm} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
}
