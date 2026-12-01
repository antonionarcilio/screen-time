import { useId } from 'react';
import { Input } from '@/ui/components/ui/input';
import { Label } from '@/ui/components/ui/label';

interface RuleTextFieldProps {
  label: string;
  placeholder: string;
  value: string;
  errorMessage?: string;
  onChange: (value: string) => void;
}

/** Error text tied to its input so assistive technology announces it. */
export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-destructive text-sm">
      {message}
    </p>
  );
}

/** Labelled text input that exposes its validation error to assistive technology. */
export function RuleTextField(props: RuleTextFieldProps) {
  const inputId = useId();
  const errorId = `${inputId}-error`;
  return (
    <div className="flex flex-1 flex-col gap-1.5">
      <Label htmlFor={inputId}>{props.label}</Label>
      <Input
        id={inputId}
        value={props.value}
        placeholder={props.placeholder}
        aria-invalid={props.errorMessage !== undefined}
        aria-describedby={props.errorMessage ? errorId : undefined}
        onChange={(event) => props.onChange(event.target.value)}
      />
      <FieldError id={errorId} message={props.errorMessage} />
    </div>
  );
}
