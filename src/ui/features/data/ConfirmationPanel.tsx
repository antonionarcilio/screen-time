import { useId, type ReactNode } from 'react';
import { translate } from '@/platform/translate';
import { Button } from '@/ui/components/ui/button';

interface ConfirmationPanelProps {
  question: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** Longer explanation shown under the question (the monitor-everything warning). */
  children?: ReactNode;
}

function ConfirmationButtons(props: ConfirmationPanelProps) {
  return (
    <div className="flex gap-3">
      <Button variant="destructive" onClick={props.onConfirm}>
        {props.confirmLabel}
      </Button>
      <Button variant="outline" onClick={props.onCancel}>
        {translate('dataCancelButton')}
      </Button>
    </div>
  );
}

/** The step between a destructive request and its execution: nothing runs until "confirm". */
export function ConfirmationPanel(props: ConfirmationPanelProps) {
  const questionId = useId();
  const frame = 'border-destructive flex flex-col gap-3 rounded-md border p-4';
  return (
    <div role="group" aria-labelledby={questionId} className={frame}>
      <p id={questionId} className="text-sm font-medium">
        {props.question}
      </p>
      {props.children}
      <ConfirmationButtons {...props} />
    </div>
  );
}
