import { useId, useState } from 'react';
import { translate } from '@/platform/translate';
import type { Settings } from '@/schemas/settings';
import type { ScreenTimeDatabase } from '@/storage/database';
import { turnMonitoringModeOff, type ObservedDataChoice } from '@/storage/observed-data-controls';
import { Label } from '@/ui/components/ui/label';
import { Switch } from '@/ui/components/ui/switch';
import { ConfirmationPanel } from '@/ui/features/data/ConfirmationPanel';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { MonitorEverythingOffConfirmation } from './MonitorEverythingOffConfirmation';
import { useSettingSaver } from './use-setting-saver';

const WARNING_MESSAGE_NAMES = [
  'settingsMonitorEverythingWarningRecorded',
  'settingsMonitorEverythingWarningNotRecorded',
  'settingsMonitorEverythingWarningStorage',
  'settingsMonitorEverythingWarningDeletion',
];

// Plain and complete on purpose: this text is the main protection of the mode, so the user reads
// what is stored, what is not, where and how to delete it before anything starts recording.
function MonitorEverythingWarning() {
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm">
      {WARNING_MESSAGE_NAMES.map((messageName) => (
        <li key={messageName}>{translate(messageName)}</li>
      ))}
    </ul>
  );
}

interface MonitorEverythingConfirmationProps {
  onConfirm: () => void;
  onCancel: () => void;
}

function MonitorEverythingConfirmation(props: MonitorEverythingConfirmationProps) {
  return (
    <ConfirmationPanel
      question={translate('settingsMonitorEverythingConfirmQuestion')}
      confirmLabel={translate('settingsMonitorEverythingConfirmButton')}
      onConfirm={props.onConfirm}
      onCancel={props.onCancel}
    >
      <MonitorEverythingWarning />
    </ConfirmationPanel>
  );
}

type PendingChange = 'turning-on' | 'turning-off' | null;

// Turning ON or OFF only opens a confirmation: nothing is saved (and nothing starts or stops
// recording) until the user confirms. Turning OFF also asks what to do with the observed data.
function useMonitorEverythingFlow(database: ScreenTimeDatabase) {
  const { save, errorMessage } = useSettingSaver();
  const [pending, setPending] = useState<PendingChange>(null);

  async function confirmTurningOn() {
    setPending(null);
    await save({ monitoringMode: 'all' });
  }

  async function confirmTurningOff(choice: ObservedDataChoice) {
    setPending(null);
    await save(() => turnMonitoringModeOff(database, choice));
  }

  return {
    pending,
    errorMessage,
    requestChange: (checked: boolean) => setPending(checked ? 'turning-on' : 'turning-off'),
    confirmTurningOn: () => void confirmTurningOn(),
    confirmTurningOff: (choice: ObservedDataChoice) => void confirmTurningOff(choice),
    cancel: () => setPending(null),
  };
}

interface MonitorEverythingSwitchProps {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}

function MonitorEverythingSwitch({ enabled, onChange }: MonitorEverythingSwitchProps) {
  const switchId = useId();
  return (
    <div className="flex items-center gap-3">
      <Switch id={switchId} checked={enabled} onCheckedChange={onChange} />
      <Label htmlFor={switchId}>{translate('settingsMonitorEverythingLabel')}</Label>
    </div>
  );
}

type MonitorEverythingFlow = ReturnType<typeof useMonitorEverythingFlow>;

function MonitorEverythingConfirmations({ flow }: { flow: MonitorEverythingFlow }) {
  if (flow.pending === 'turning-on') {
    return (
      <MonitorEverythingConfirmation onConfirm={flow.confirmTurningOn} onCancel={flow.cancel} />
    );
  }
  if (flow.pending !== 'turning-off') return null;
  return (
    <MonitorEverythingOffConfirmation onConfirm={flow.confirmTurningOff} onCancel={flow.cancel} />
  );
}

/** Switch for the "monitor everything" mode; both directions need a confirmation. */
export function MonitorEverythingSetting(props: {
  settings: Settings;
  database: ScreenTimeDatabase;
}) {
  const flow = useMonitorEverythingFlow(props.database);
  return (
    <div className="flex flex-col gap-1.5">
      <MonitorEverythingSwitch
        enabled={props.settings.monitoringMode === 'all'}
        onChange={flow.requestChange}
      />
      <p className="text-muted-foreground text-sm">{translate('settingsMonitorEverythingHelp')}</p>
      <MonitorEverythingConfirmations flow={flow} />
      <FieldError id="monitor-everything-error" message={flow.errorMessage} />
    </div>
  );
}
