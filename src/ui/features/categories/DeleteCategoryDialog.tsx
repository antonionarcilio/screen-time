import { TriangleAlertIcon } from 'lucide-react';
import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import { Alert, AlertDescription } from '@/ui/components/ui/alert';
import { Button } from '@/ui/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/ui/dialog';

interface DeleteCategoryDialogProps {
  category: Category;
  siteCount: number;
  /** Limits that target the category and are removed with it. */
  limitCount: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

function describeSites(siteCount: number): string {
  if (siteCount === 0) return translate('categoriesDeleteDescriptionNone');
  if (siteCount === 1) return translate('categoriesDeleteDescriptionOne');
  return translate('categoriesDeleteDescriptionMany', [String(siteCount)]);
}

function consequences(siteCount: number, limitCount: number): string[] {
  const notices: string[] = [];
  if (siteCount > 0) notices.push(translate('categoriesDeleteSitesNotice'));
  if (limitCount > 0) notices.push(translate('categoriesDeleteLimitsNotice', [String(limitCount)]));
  return notices;
}

function ConsequenceNotice({ notices }: { notices: string[] }) {
  if (notices.length === 0) return null;
  return (
    <Alert tone="warning" role="note">
      <TriangleAlertIcon aria-hidden="true" />
      <AlertDescription>
        {notices.map((notice) => (
          <p key={notice}>{notice}</p>
        ))}
      </AlertDescription>
    </Alert>
  );
}

function DeleteButtons({ onConfirm }: { onConfirm: () => void }) {
  return (
    <DialogFooter>
      <DialogClose asChild>
        <Button variant="outline">{translate('categoriesCancelButton')}</Button>
      </DialogClose>
      <Button variant="destructive" onClick={onConfirm}>
        {translate('categoriesDeleteConfirm')}
      </Button>
    </DialogFooter>
  );
}

/** Asks before a category is deleted and says what goes with it: its sites become uncategorized, its limits are removed. */
export function DeleteCategoryDialog(props: DeleteCategoryDialogProps) {
  const { category, siteCount, limitCount } = props;
  const notices = consequences(siteCount, limitCount);
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{translate('categoriesDeleteDialogTitle', [category.name])}</DialogTitle>
          <DialogDescription>{describeSites(siteCount)}</DialogDescription>
        </DialogHeader>
        {notices.length > 0 && (
          <div className="px-6 py-4">
            <ConsequenceNotice notices={notices} />
          </div>
        )}
        <DeleteButtons onConfirm={props.onConfirm} />
      </DialogContent>
    </Dialog>
  );
}
