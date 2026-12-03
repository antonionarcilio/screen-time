import { useState } from 'react';
import { translate } from '@/platform/translate';
import type { ObservedDataChoice } from '@/storage/observed-data-controls';
import { ConfirmationDialog } from '@/ui/components/ConfirmationDialog';

const CHOICES: Array<{ choice: ObservedDataChoice; messageName: string }> = [
  { choice: 'keep', messageName: 'settingsMonitorEverythingOffKeep' },
  { choice: 'delete', messageName: 'settingsMonitorEverythingOffDelete' },
];

interface ObservedDataChoiceFieldsProps {
  selected: ObservedDataChoice;
  onSelect: (choice: ObservedDataChoice) => void;
}

function ObservedDataChoiceRadio(
  props: { choice: ObservedDataChoice; messageName: string } & ObservedDataChoiceFieldsProps,
) {
  return (
    <label className="flex items-center gap-2.5">
      <input
        type="radio"
        name="observed-data-choice"
        className="accent-primary size-4"
        checked={props.selected === props.choice}
        onChange={() => props.onSelect(props.choice)}
      />
      {translate(props.messageName)}
    </label>
  );
}

function ObservedDataChoiceFields(props: ObservedDataChoiceFieldsProps) {
  return (
    <div
      role="radiogroup"
      aria-label={translate('settingsMonitorEverythingOffChoiceLabel')}
      className="flex flex-col gap-2.5 text-sm"
    >
      {CHOICES.map((option) => (
        <ObservedDataChoiceRadio key={option.choice} {...option} {...props} />
      ))}
    </div>
  );
}

interface MonitorEverythingOffConfirmationProps {
  onConfirm: (choice: ObservedDataChoice) => void;
  onCancel: () => void;
}

/**
 * The question asked when the mode is turned off. "Keep until the retention expires" is selected
 * first on purpose, so a quick click never loses data.
 */
export function MonitorEverythingOffConfirmation(props: MonitorEverythingOffConfirmationProps) {
  const [choice, setChoice] = useState<ObservedDataChoice>('keep');
  return (
    <ConfirmationDialog
      title={translate('settingsMonitorEverythingOffQuestion')}
      confirmLabel={translate('settingsMonitorEverythingOffConfirmButton')}
      cancelLabel={translate('dataCancelButton')}
      onConfirm={() => props.onConfirm(choice)}
      onCancel={props.onCancel}
    >
      <ObservedDataChoiceFields selected={choice} onSelect={setChoice} />
    </ConfirmationDialog>
  );
}
