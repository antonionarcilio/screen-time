import { useId, useState } from 'react';
import { translate } from '@/platform/translate';
import type { Settings } from '@/schemas/settings';
import { Label } from '@/ui/components/ui/label';
import { Switch } from '@/ui/components/ui/switch';
import { ConfirmationPanel } from '@/ui/features/data/ConfirmationPanel';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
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

// Turning ON only opens the warning: nothing is saved (and nothing records) until the user
// confirms. Turning OFF saves at once; what happens to already observed data is a later ticket.
function useMonitorEverythingFlow() {
  const { save, errorMessage } = useSettingSaver();
  const [confirming, setConfirming] = useState(false);

  async function confirmTurningOn() {
    setConfirming(false);
    await save({ monitoringMode: 'all' });
  }

  function requestChange(checked: boolean) {
    if (checked) return setConfirming(true);
    void save({ monitoringMode: 'allowlist' });
  }

  return {
    confirming,
    errorMessage,
    requestChange,
    confirmTurningOn: () => void confirmTurningOn(),
    cancel: () => setConfirming(false),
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

/** Switch for the "monitor everything" mode; turning it on needs the confirmed warning. */
export function MonitorEverythingSetting({ settings }: { settings: Settings }) {
  const flow = useMonitorEverythingFlow();
  return (
    <div className="flex flex-col gap-1.5">
      <MonitorEverythingSwitch
        enabled={settings.monitoringMode === 'all'}
        onChange={flow.requestChange}
      />
      <p className="text-muted-foreground text-sm">{translate('settingsMonitorEverythingHelp')}</p>
      {flow.confirming && (
        <MonitorEverythingConfirmation onConfirm={flow.confirmTurningOn} onCancel={flow.cancel} />
      )}
      <FieldError id="monitor-everything-error" message={flow.errorMessage} />
    </div>
  );
}
