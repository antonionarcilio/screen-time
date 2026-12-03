import { PencilIcon } from 'lucide-react';
import type { ActiveSiteLimit } from '@/core/active-site/active-site-limit';
import { translate } from '@/platform/translate';
import { limitScopeText } from './limit-text';

/** Which budget the card shows, with the link that edits it (or opens the Options page). */
export function SiteCardFooter({ limit, onEdit }: { limit: ActiveSiteLimit; onEdit: () => void }) {
  const exhaustedHard = limit.state === 'exhausted' && limit.mode === 'hard';
  const scope = exhaustedHard ? translate('popupHardExhaustedNote') : limitScopeText(limit, true);
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted-foreground text-[11px] leading-tight">{scope}</span>
      <button
        type="button"
        className="text-accent flex items-center gap-1 text-xs leading-tight font-medium"
        onClick={onEdit}
      >
        <PencilIcon className="size-3" aria-hidden="true" />
        {translate('popupEditLimit')}
      </button>
    </div>
  );
}
