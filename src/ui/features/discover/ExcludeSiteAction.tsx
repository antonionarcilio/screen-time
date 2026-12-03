import { EyeOffIcon } from 'lucide-react';
import { useState } from 'react';
import { translate } from '@/platform/translate';
import type { ScreenTimeDatabase } from '@/storage/database';
import { excludeObservedSite } from '@/storage/exclude-observed-site';
import { Button } from '@/ui/components/ui/button';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { ExcludeSiteDialog } from './ExcludeSiteDialog';

interface ExcludeSiteActionProps {
  hostname: string;
  database: ScreenTimeDatabase;
}

// Nothing is added or deleted until the user confirms: the question says what will go.
function useExcludeFlow({ hostname, database }: ExcludeSiteActionProps) {
  const [confirming, setConfirming] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  async function confirm() {
    try {
      await excludeObservedSite(database, hostname);
      setErrorMessage(undefined);
    } catch (error) {
      setErrorMessage(translate('discoverExcludeFailed', [(error as Error).message]));
    }
    setConfirming(false);
  }
  return { confirming, errorMessage, confirm: () => void confirm(), setConfirming };
}

function ExcludeButton(props: { hostname: string; onClick: () => void; errorMessage?: string }) {
  const { hostname } = props;
  return (
    <div className="flex flex-col gap-1.5">
      <Button
        variant="outline"
        size="sm"
        className="text-destructive hover:text-destructive text-[13px]"
        aria-label={translate('discoverExcludeAction', [hostname])}
        onClick={props.onClick}
      >
        <EyeOffIcon aria-hidden="true" />
        {translate('discoverExcludeButton')}
      </Button>
      <FieldError id={`discover-exclude-error-${hostname}`} message={props.errorMessage} />
    </div>
  );
}

/**
 * The "Exclude" button of one observed site: after a confirmation dialog it adds the hostname to the
 * exclusion list and deletes what was recorded for it and its subdomains.
 */
export function ExcludeSiteAction(props: ExcludeSiteActionProps) {
  const { hostname } = props;
  const flow = useExcludeFlow(props);
  const onClick = () => flow.setConfirming(true);
  return (
    <>
      <ExcludeButton hostname={hostname} onClick={onClick} errorMessage={flow.errorMessage} />
      {flow.confirming && (
        <ExcludeSiteDialog
          hostname={hostname}
          onConfirm={flow.confirm}
          onClose={() => flow.setConfirming(false)}
        />
      )}
    </>
  );
}
