import type { ReactNode } from 'react';
import { InfoIcon } from 'lucide-react';
import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import { addCategory, updateCategory } from '@/storage/category-repository';
import { Alert, AlertDescription } from '@/ui/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/ui/dialog';
import { DEFAULT_CATEGORY_COLOR } from './category-palette';
import { CategoryDialogForm } from './CategoryDialogForm';

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: readonly Category[];
}

interface DialogFrameProps extends Pick<DialogProps, 'open' | 'onOpenChange'> {
  titleMessageName: string;
  descriptionMessageName: string;
  children: ReactNode;
}

function DialogFrame(props: DialogFrameProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{translate(props.titleMessageName)}</DialogTitle>
          <DialogDescription>{translate(props.descriptionMessageName)}</DialogDescription>
        </DialogHeader>
        {props.children}
      </DialogContent>
    </Dialog>
  );
}

function NewCategoryForm({ categories, onOpenChange }: Omit<DialogProps, 'open'>) {
  const save = async (draft: Parameters<typeof addCategory>[0]) => {
    await addCategory(draft);
    onOpenChange(false);
  };
  return (
    <CategoryDialogForm
      categories={categories}
      initialValues={{ name: '', color: DEFAULT_CATEGORY_COLOR }}
      submitMessageName="categoriesCreateButton"
      nameHint={translate('categoriesNameHint')}
      onSubmit={save}
    />
  );
}

/** Dialog to create a category; closes itself once the category is saved. */
export function NewCategoryDialog(props: DialogProps) {
  return (
    <DialogFrame
      open={props.open}
      onOpenChange={props.onOpenChange}
      titleMessageName="categoriesNewDialogTitle"
      descriptionMessageName="categoriesNewDialogDescription"
    >
      <NewCategoryForm categories={props.categories} onOpenChange={props.onOpenChange} />
    </DialogFrame>
  );
}

function ColorNotice() {
  return (
    <Alert tone="info" role="note">
      <InfoIcon aria-hidden="true" />
      <AlertDescription>{translate('categoriesEditColorNotice')}</AlertDescription>
    </Alert>
  );
}

function EditCategoryForm(props: Omit<DialogProps, 'open'> & { category: Category }) {
  const { categories, category, onOpenChange } = props;
  const save = async (draft: Parameters<typeof updateCategory>[1]) => {
    await updateCategory(category.id, draft);
    onOpenChange(false);
  };
  return (
    <CategoryDialogForm
      categories={categories}
      initialValues={category}
      ignoredCategoryId={category.id}
      submitMessageName="categoriesSaveButton"
      onSubmit={save}
    >
      <ColorNotice />
    </CategoryDialogForm>
  );
}

/** Dialog to rename and recolor a category; closes itself once the change is saved. */
export function EditCategoryDialog(props: DialogProps & { category: Category }) {
  return (
    <DialogFrame
      open={props.open}
      onOpenChange={props.onOpenChange}
      titleMessageName="categoriesEditDialogTitle"
      descriptionMessageName="categoriesEditDialogDescription"
    >
      <EditCategoryForm {...props} />
    </DialogFrame>
  );
}
