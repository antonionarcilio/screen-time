import { useState } from 'react';
import { PencilIcon, Trash2Icon, type LucideIcon } from 'lucide-react';
import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import { removeCategory } from '@/storage/category-repository';
import { Badge } from '@/ui/components/ui/badge';
import { Button } from '@/ui/components/ui/button';
import { cn } from '@/ui/lib/utils';
import { EditCategoryDialog } from './CategoryDialogs';
import { DeleteCategoryDialog } from './DeleteCategoryDialog';
import { useCategoryDeletion } from './use-category-deletion';

interface CategoryRowProps {
  category: Category;
  categories: readonly Category[];
  /** Undefined while the sites are still loading, so no wrong count flashes. */
  siteCount: number | undefined;
}

function describeSiteCount(siteCount: number): string {
  if (siteCount === 1) return translate('categoriesSiteCountOne');
  return translate('categoriesSiteCountMany', [String(siteCount)]);
}

interface RowIconButtonProps {
  icon: LucideIcon;
  label: string;
  className: string;
  onClick: () => void;
}

function RowIconButton({ icon: Icon, label, className, onClick }: RowIconButtonProps) {
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className={cn('size-7', className)}
      aria-label={label}
      onClick={onClick}
    >
      <Icon className="size-3.5" />
    </Button>
  );
}

function RowActions(props: { category: Category; onEdit: () => void; onRemove: () => void }) {
  const { name } = props.category;
  return (
    <div className="flex items-center gap-1">
      <RowIconButton
        icon={PencilIcon}
        label={translate('categoriesEditAction', [name])}
        className="text-muted-foreground"
        onClick={props.onEdit}
      />
      <RowIconButton
        icon={Trash2Icon}
        label={translate('categoriesRemoveAction', [name])}
        className="text-destructive"
        onClick={props.onRemove}
      />
    </div>
  );
}

function CategorySummary({
  category,
  siteCount,
}: Pick<CategoryRowProps, 'category' | 'siteCount'>) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="size-3 shrink-0 rounded-full"
        style={{ backgroundColor: category.color }}
      />
      <p className="text-[13px]">{category.name}</p>
      {siteCount !== undefined && (
        <Badge className="rounded-[6px] px-2 py-0.5">{describeSiteCount(siteCount)}</Badge>
      )}
    </div>
  );
}

interface RowDialogsProps extends CategoryRowProps {
  editing: boolean;
  onEditingChange: (open: boolean) => void;
  deletion: ReturnType<typeof useCategoryDeletion>;
}

function RowDialogs(props: RowDialogsProps) {
  const { category, categories, deletion } = props;
  return (
    <>
      <EditCategoryDialog
        {...{ category, categories }}
        open={props.editing}
        onOpenChange={props.onEditingChange}
      />
      <DeleteCategoryDialog
        category={category}
        open={deletion.limitCount !== null}
        onOpenChange={(open) => !open && deletion.cancel()}
        siteCount={props.siteCount ?? 0}
        limitCount={deletion.limitCount ?? 0}
        onConfirm={() => void removeCategory(category.id)}
      />
    </>
  );
}

/** One category: its color, name, site count and the edit and delete controls with their dialogs. */
export function CategoryRow(props: CategoryRowProps) {
  const [editing, setEditing] = useState(false);
  const deletion = useCategoryDeletion(props.category.id);
  return (
    <li className="flex h-[52px] items-center justify-between border-b px-4 last:border-b-0">
      <CategorySummary category={props.category} siteCount={props.siteCount} />
      <RowActions
        category={props.category}
        onEdit={() => setEditing(true)}
        onRemove={() => void deletion.request()}
      />
      <RowDialogs {...props} editing={editing} onEditingChange={setEditing} deletion={deletion} />
    </li>
  );
}
