import { useState } from 'react';
import { readLocalTimeZone } from '@/platform/time-zone';
import { translate } from '@/platform/translate';
import type { ScreenTimeDatabase } from '@/storage/database';
import { usePopupSnapshot } from '@/ui/hooks/use-popup-snapshot';
import { PopupScreen, type PopupTab } from './PopupScreen';
import { usePopupActions } from './use-popup-actions';

interface PopupPageProps {
  database: ScreenTimeDatabase;
  /** Clock reading; injectable so tests control "now". */
  readNow?: () => number;
}

function LoadFailure({ detail }: { detail: string }) {
  return (
    <p role="alert" className="text-destructive p-3.5 text-sm">
      {translate('popupLoadFailed', [detail])}
    </p>
  );
}

/**
 * The toolbar popup: the Active site card, today's overview, the day's limits and the way to the
 * full page. Reads Dexie and local storage live; writes only through `usePopupActions`.
 */
export function PopupPage({ database, readNow = Date.now }: PopupPageProps) {
  const timeZone = readLocalTimeZone();
  const state = usePopupSnapshot(database, readNow, timeZone);
  const { actions, failure } = usePopupActions(readNow, timeZone);
  const [tab, setTab] = useState<PopupTab>('today');
  const [editing, setEditing] = useState(false);
  if (state.status === 'loading') return null;
  if (state.status === 'failed') return <LoadFailure detail={state.detail} />;
  const view = { tab, onTabChange: setTab, editing, onEditingChange: setEditing };
  return <PopupScreen snapshot={state.snapshot} actions={actions} failure={failure} {...view} />;
}
