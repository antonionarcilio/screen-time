import type { ReactNode } from 'react';
import { NO_POPUP_ACTIONS } from '@/ui/features/popup/popup-actions';
import { PopupScreen, type PopupTab } from '@/ui/features/popup/PopupScreen';
import type { PopupSnapshot } from '@/ui/hooks/use-popup-snapshot';
import { sampleLimit, sampleSite, sampleSnapshot } from '@/testing/popup-fixtures';
import { GallerySection } from '../GallerySection';

const MINUTE = 60_000;

interface PopupState {
  identifier: string;
  title: string;
  snapshot: PopupSnapshot;
  tab?: PopupTab;
  editing?: boolean;
}

const exhaustedSite = (mode: 'soft' | 'hard') =>
  sampleSite({
    usedTodayMilliseconds: 60 * MINUTE,
    limit: sampleLimit({ mode, state: 'exhausted', usedMilliseconds: 60 * MINUTE }),
  });

const nearSite = sampleSite({
  usedTodayMilliseconds: 56.13 * MINUTE,
  visitCount: 5,
  currentSessionMilliseconds: 31 * MINUTE + 2_000,
  limit: sampleLimit({ state: 'near', usedMilliseconds: 56.13 * MINUTE }),
});

// One entry per prototype state of Popup v2; every one is drawn from props, because the real
// popup reads the focused tab and the extension cannot be pointed at a chosen state.
const POPUP_STATES: PopupState[] = [
  { identifier: 'popup-active', title: 'Popup: limit active', snapshot: sampleSnapshot() },
  {
    identifier: 'popup-near',
    title: 'Popup: near the limit',
    snapshot: sampleSnapshot({ site: nearSite }),
  },
  {
    identifier: 'popup-no-limit',
    title: 'Popup: no limit',
    snapshot: sampleSnapshot({ site: sampleSite({ limit: null }) }),
  },
  {
    identifier: 'popup-unmonitored',
    title: 'Popup: unmonitored site',
    snapshot: sampleSnapshot({
      site: sampleSite({
        hostname: 'news.ycombinator.com',
        status: 'unmonitored',
        ruleId: null,
        category: null,
        limit: null,
      }),
    }),
  },
  {
    identifier: 'popup-editing',
    title: 'Popup: editing the limit',
    snapshot: sampleSnapshot(),
    editing: true,
  },
  {
    identifier: 'popup-limits-tab',
    title: 'Popup: Limits tab',
    snapshot: sampleSnapshot(),
    tab: 'limits',
  },
  {
    identifier: 'popup-exhausted-soft',
    title: 'Popup: limit exhausted (soft)',
    snapshot: sampleSnapshot({ site: exhaustedSite('soft') }),
  },
  {
    identifier: 'popup-exhausted-hard',
    title: 'Popup: limit exhausted (hard)',
    snapshot: sampleSnapshot({ site: exhaustedSite('hard') }),
  },
];

function PopupFrame({ state, children }: { state: PopupState; children: ReactNode }) {
  return (
    <div
      data-popup-state={state.identifier}
      className="border-border w-[362px] overflow-hidden rounded-xl border"
    >
      {children}
    </div>
  );
}

function PopupStateSection({ state }: { state: PopupState }) {
  return (
    <GallerySection identifier={state.identifier} title={state.title}>
      <PopupFrame state={state}>
        <PopupScreen
          snapshot={state.snapshot}
          tab={state.tab ?? 'today'}
          onTabChange={() => {}}
          editing={state.editing ?? false}
          onEditingChange={() => {}}
          actions={NO_POPUP_ACTIONS}
          failure={null}
        />
      </PopupFrame>
    </GallerySection>
  );
}

/** The eight states of the toolbar popup, each in its own section. */
export function PopupSections() {
  return (
    <>
      {POPUP_STATES.map((state) => (
        <PopupStateSection key={state.identifier} state={state} />
      ))}
    </>
  );
}
