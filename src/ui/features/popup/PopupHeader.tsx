import { SettingsIcon } from 'lucide-react';
import { translate } from '@/platform/translate';

function Brand() {
  return (
    <div className="flex items-center gap-2">
      <h1 className="text-sm leading-tight font-semibold">{translate('extensionName')}</h1>
      <span className="bg-feedback-success size-1.5 rounded-full" aria-hidden="true" />
      <span className="text-muted-foreground text-[11px] leading-tight">
        {translate('popupStatusMonitoring')}
      </span>
    </div>
  );
}

/** The brand, the monitoring status and the shortcut to the Options page. */
export function PopupHeader({ onOpenSettings }: { onOpenSettings: () => void }) {
  return (
    <header className="flex items-center justify-between">
      <Brand />
      <button
        type="button"
        aria-label={translate('popupSettingsLabel')}
        className="text-muted-foreground hover:text-foreground"
        onClick={onOpenSettings}
      >
        <SettingsIcon className="size-4" aria-hidden="true" />
      </button>
    </header>
  );
}
