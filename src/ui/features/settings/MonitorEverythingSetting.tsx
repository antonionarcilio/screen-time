import { useState } from 'react';
import { TriangleAlertIcon } from 'lucide-react';
import { translate } from '@/platform/translate';
import type { Settings } from '@/schemas/settings';
import type { ScreenTimeDatabase } from '@/storage/database';
import { turnMonitoringModeOff, type ObservedDataChoice } from '@/storage/observed-data-controls';
import { ConfirmationDialog } from '@/ui/components/ConfirmationDialog';
import { SettingRow } from '@/ui/components/SettingRow';
import { Alert, AlertDescription } from '@/ui/components/ui/alert';
import { Switch } from '@/ui/components/ui/switch';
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
    <Alert tone="warning" role="note">
      <TriangleAlertIcon aria-hidden="true" />
      <AlertDescription>
        <ul className="list-disc space-y-1 pl-4">
          {WARNING_MESSAGE_NAMES.map((messageName) => (
            <li key={messageName}>{translate(messageName)}</li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  );
}

interface MonitorEverythingConfirmationProps {
  onConfirm: () => void;
  onCancel: () => void;
}

function MonitorEverythingConfirmation(props: MonitorEverythingConfirmationProps) {
  return (
    <ConfirmationDialog
      title={translate('settingsMonitorEverythingConfirmQuestion')}
      confirmLabel={translate('settingsMonitorEverythingConfirmButton')}
      cancelLabel={translate('dataCancelButton')}
      onConfirm={props.onConfirm}
      onCancel={props.onCancel}
    >
      <MonitorEverythingWarning />
    </ConfirmationDialog>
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

function MonitorEverythingRow(props: { enabled: boolean; onChange: (enabled: boolean) => void }) {
  return (
    <SettingRow
      title={translate('settingsMonitorEverythingLabel')}
      description={translate('settingsMonitorEverythingHelp')}
    >
      <Switch
        aria-label={translate('settingsMonitorEverythingLabel')}
        checked={props.enabled}
        onCheckedChange={props.onChange}
      />
    </SettingRow>
  );
}

/** Switch for the "monitor everything" mode; both directions need a confirmation. */
export function MonitorEverythingSetting(props: {
  settings: Settings;
  database: ScreenTimeDatabase;
}) {
  const flow = useMonitorEverythingFlow(props.database);
  return (
    <div>
      <MonitorEverythingRow
        enabled={props.settings.monitoringMode === 'all'}
        onChange={flow.requestChange}
      />
      <MonitorEverythingConfirmations flow={flow} />
      <FieldError id="monitor-everything-error" message={flow.errorMessage} />
    </div>
  );
}
