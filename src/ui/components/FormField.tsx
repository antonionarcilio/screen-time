import { useId, type ReactNode } from 'react';
import { Label } from '@/ui/components/ui/label';
import { cn } from '@/ui/lib/utils';

/** Props the control must spread so the label, hint and error are tied to it. */
export interface FormFieldControlProps {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
}

interface FormFieldProps {
  label: string;
  /** Help text under the control; replaced by the error while there is one. */
  hint?: string;
  error?: string;
  /** Sizes the field inside its row, for example a fixed width in an inline form. */
  className?: string;
  /** Restyles the label, for example the muted weight of an inline card. */
  labelClassName?: string;
  children: (control: FormFieldControlProps) => ReactNode;
}

function FormFieldMessage(props: { id: string; hint?: string; error?: string }) {
  const { error, hint } = props;
  if (error === undefined && hint === undefined) return null;
  return (
    <p
      id={props.id}
      role={error ? 'alert' : undefined}
      className={error ? 'text-destructive text-[11px]' : 'text-muted-foreground text-[11px]'}
    >
      {error ?? hint}
    </p>
  );
}

/**
 * Label, control, and a hint that turns into an error message. The control comes from a render
 * function so any input, select or custom control receives the ids that assistive technology needs.
 *
 * @example <FormField label="Name" hint="Shown in lists">{(control) => <Input {...control} />}</FormField>
 */
export function FormField(props: FormFieldProps) {
  const { label, hint, error, className, labelClassName, children } = props;
  const controlId = useId();
  const messageId = `${controlId}-message`;
  const hasMessage = error !== undefined || hint !== undefined;
  return (
    <div data-slot="form-field" className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={controlId} className={cn('text-xs', labelClassName)}>
        {label}
      </Label>
      {children({
        id: controlId,
        'aria-invalid': error !== undefined,
        'aria-describedby': hasMessage ? messageId : undefined,
      })}
      <FormFieldMessage id={messageId} hint={hint} error={error} />
    </div>
  );
}
