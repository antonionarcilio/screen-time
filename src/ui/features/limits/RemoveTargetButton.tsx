import { useState } from 'react';
import { limitsOfTarget } from '@/core/limits/limit-targets';
import { translate } from '@/platform/translate';
import { listLimits } from '@/storage/limit-repository';
import { Button } from '@/ui/components/ui/button';
import { ConfirmationPanel } from '@/ui/features/data/ConfirmationPanel';

interface RemoveTargetButtonProps {
  target: { kind: 'rule' | 'category'; id: string };
  /** Name quoted in the confirmation, for example the site's display name. */
  targetName: string;
  buttonLabelMessageName: string;
  ariaLabel: string;
  onRemove: () => void;
}

function RemovalQuestion(
  props: RemoveTargetButtonProps & { limitCount: number; onCancel: () => void },
) {
  const { limitCount } = props;
  return (
    <ConfirmationPanel
      question={translate('limitsRemoveTarget', [props.targetName, String(limitCount)])}
      confirmLabel={translate('limitsRemoveTargetConfirm')}
      onConfirm={props.onRemove}
      onCancel={props.onCancel}
    />
  );
}

// null while nothing is asked; otherwise how many limits the removal would take with it.
function useRemovalRequest(props: RemoveTargetButtonProps) {
  const [limitCount, setLimitCount] = useState<number | null>(null);
  const request = async () => {
    const count = limitsOfTarget(await listLimits(), props.target).length;
    if (count === 0) return props.onRemove();
    setLimitCount(count);
  };
  return { limitCount, request, cancel: () => setLimitCount(null) };
}

/**
 * The remove button of a site or category. Deleting it also deletes its limits, so when it has
 * any the click first asks for confirmation and says how many limits will go; with none it
 * removes straight away. The count is read at click time, never from a possibly stale view.
 *
 * @example <RemoveTargetButton target={{ kind: 'rule', id: rule.id }} ... onRemove={remove} />
 */
export function RemoveTargetButton(props: RemoveTargetButtonProps) {
  const { limitCount, request, cancel } = useRemovalRequest(props);
  if (limitCount !== null) {
    return <RemovalQuestion {...props} limitCount={limitCount} onCancel={cancel} />;
  }
  return (
    <Button variant="outline" size="sm" aria-label={props.ariaLabel} onClick={() => void request()}>
      {translate(props.buttonLabelMessageName)}
    </Button>
  );
}
