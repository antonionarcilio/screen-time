import { useId } from 'react';
import { Input } from '@/ui/components/ui/input';
import { Label } from '@/ui/components/ui/label';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { cn } from '@/ui/lib/utils';

interface CategoryNameFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  errorMessage?: string;
  /** Help text under the input; replaced by the error when there is one. */
  hint?: string;
  labelClassName?: string;
}

function describedBy(props: CategoryNameFieldProps, hintId: string, errorId: string) {
  if (props.errorMessage) return errorId;
  return props.hint === undefined ? undefined : hintId;
}

function FieldMessage(props: { hint?: string; hintId: string; errorId: string; error?: string }) {
  if (props.error) return <FieldError id={props.errorId} message={props.error} />;
  if (props.hint === undefined) return null;
  return (
    <p id={props.hintId} className="text-muted-foreground text-[11px]">
      {props.hint}
    </p>
  );
}

function NameInput(props: CategoryNameFieldProps & { id: string; describedById?: string }) {
  return (
    <Input
      id={props.id}
      value={props.value}
      placeholder={props.placeholder}
      className="text-[13px] md:text-[13px]"
      aria-invalid={props.errorMessage !== undefined}
      aria-describedby={props.describedById}
      onChange={(event) => props.onChange(event.target.value)}
    />
  );
}

/** Labelled category name input that exposes its hint and validation error to assistive technology. */
export function CategoryNameField(props: CategoryNameFieldProps) {
  const inputId = useId();
  const [errorId, hintId] = [`${inputId}-error`, `${inputId}-hint`];
  return (
    <div className="flex flex-1 flex-col gap-1.5">
      <Label htmlFor={inputId} className={cn('text-xs', props.labelClassName)}>
        {props.label}
      </Label>
      <NameInput {...props} id={inputId} describedById={describedBy(props, hintId, errorId)} />
      <FieldMessage
        hint={props.hint}
        hintId={hintId}
        errorId={errorId}
        error={props.errorMessage}
      />
    </div>
  );
}
