import { translate } from '@/platform/translate';
import type { Limit, LimitDraft } from '@/schemas/limit';
import { addLimit, updateLimit } from '@/storage/limit-repository';
import { DialogFrame } from '@/ui/components/DialogFrame';
import { Button } from '@/ui/components/ui/button';
import { DialogClose, DialogFooter } from '@/ui/components/ui/dialog';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { LimitFormFields } from './LimitFormFields';
import { useLimitForm, type LimitFormOptions } from './use-limit-form';

interface LimitDialogProps extends Pick<LimitFormOptions, 'limits' | 'rules' | 'categories'> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface LimitDialogFormProps extends LimitFormOptions {
  submitMessageName: string;
}

function DialogButtons({ submitMessageName }: { submitMessageName: string }) {
  return (
    <DialogFooter>
      <DialogClose asChild>
        <Button type="button" variant="outline">
          {translate('limitsCancelButton')}
        </Button>
      </DialogClose>
      <Button type="submit">{translate(submitMessageName)}</Button>
    </DialogFooter>
  );
}

// The form sits between the dialog header and footer, so it uses `display: contents`.
function LimitDialogForm({ submitMessageName, ...options }: LimitDialogFormProps) {
  const form = useLimitForm(options);
  return (
    <form onSubmit={form.submit} noValidate className="contents">
      <div className="flex flex-col gap-4 px-6 py-4">
        <LimitFormFields
          form={form}
          rules={options.rules}
          categories={options.categories}
          layout="dialog"
          targetLocked={options.initialLimit !== undefined}
        />
        <FieldError id="limit-form-error" message={form.errors.form} />
      </div>
      <DialogButtons submitMessageName={submitMessageName} />
    </form>
  );
}

type SaveDraft = (draft: LimitDraft) => Promise<unknown>;

// Both dialogs close themselves once the limit is saved; a failed save keeps them open.
const closeAfter =
  (onOpenChange: (open: boolean) => void, save: SaveDraft) => async (draft: LimitDraft) => {
    await save(draft);
    onOpenChange(false);
  };

/**
 * Dialog to create a limit; closes itself once the limit is saved.
 *
 * @example <NewLimitDialog open={open} onOpenChange={setOpen} limits={limits} rules={rules} categories={categories} />
 */
export function NewLimitDialog(props: LimitDialogProps) {
  const save = closeAfter(props.onOpenChange, addLimit);
  return (
    <DialogFrame
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={translate('limitsNewDialogTitle')}
      description={translate('limitsNewDialogDescription')}
    >
      <LimitDialogForm {...props} submitMessageName="limitsCreateButton" onSubmit={save} />
    </DialogFrame>
  );
}

/** Dialog to change the allowance, mode and extra minutes of a limit; its target stays fixed. */
export function EditLimitDialog(props: LimitDialogProps & { limit: Limit }) {
  const save = closeAfter(props.onOpenChange, (draft) => updateLimit(props.limit.id, draft));
  return (
    <DialogFrame
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={translate('limitsEditDialogTitle')}
      description={translate('limitsEditDialogDescription')}
    >
      <LimitDialogForm
        {...props}
        initialLimit={props.limit}
        submitMessageName="limitsSaveChangesButton"
        onSubmit={save}
      />
    </DialogFrame>
  );
}
