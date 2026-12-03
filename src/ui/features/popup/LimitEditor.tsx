import { useState } from 'react';
import { ExternalLinkIcon, Trash2Icon } from 'lucide-react';
import type { ActiveSiteDescription } from '@/core/active-site/describe-active-site';
import {
  ALLOWANCE_CHIP_MINUTES,
  EDITOR_MAXIMUM_MINUTES,
  EDITOR_MINIMUM_MINUTES,
  EDITOR_STEP_MINUTES,
  initialEditorMinutes,
  remainingWithMinutes,
} from '@/core/active-site/limit-editor-minutes';
import { formatCompactClockDuration } from '@/core/reporting/format-duration';
import { translate } from '@/platform/translate';
import { DEFAULT_EXTRA_MINUTES } from '@/schemas/limit';
import { Stepper } from '@/ui/components/Stepper';
import { Button } from '@/ui/components/ui/button';
import { cn } from '@/ui/lib/utils';
import { translateDuration } from '@/ui/lib/translate-duration';
import type { PopupActions } from './popup-actions';

interface LimitEditorProps {
  site: ActiveSiteDescription;
  actions: PopupActions;
  /** Called when the editor should go away: after saving or removing, and on cancel. */
  onClose: () => void;
}

const MILLISECONDS_PER_MINUTE = 60_000;

function Chips({ minutes, onChoose }: { minutes: number; onChoose: (minutes: number) => void }) {
  return (
    <div role="group" aria-label={translate('popupEditorChipsLabel')} className="flex gap-1.5">
      {ALLOWANCE_CHIP_MINUTES.map((choice) => (
        <Button
          key={choice}
          variant={choice === minutes ? 'default' : 'outline'}
          size="sm"
          aria-pressed={choice === minutes}
          className="h-[29px] flex-1 text-xs leading-tight"
          onClick={() => onChoose(choice)}
        >
          {translateDuration(choice * MILLISECONDS_PER_MINUTE)}
        </Button>
      ))}
    </div>
  );
}

function modeNote(site: ActiveSiteDescription): string {
  if (site.limit?.mode === 'hard') return translate('popupEditorModeHard');
  const extra = site.limit?.extraMinutes ?? DEFAULT_EXTRA_MINUTES;
  return translate('popupEditorModeSoft', [String(extra)]);
}

function Summary({ site, minutes }: { site: ActiveSiteDescription; minutes: number }) {
  const used = formatCompactClockDuration(site.usedTodayMilliseconds);
  const remaining = formatCompactClockDuration(remainingWithMinutes(site, minutes));
  return (
    <p className="text-muted-foreground text-[11px] leading-tight">
      {translate('popupEditorSummary', [used, remaining])}
    </p>
  );
}

const linkClassName = 'flex items-center gap-1 text-xs leading-tight font-medium';

function ModeRow({ site, actions }: { site: ActiveSiteDescription; actions: PopupActions }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted-foreground text-[11px] leading-tight">{modeNote(site)}</span>
      <button
        type="button"
        className={cn(linkClassName, 'text-accent')}
        onClick={() => void actions.openOptions()}
      >
        <ExternalLinkIcon className="size-3" aria-hidden="true" />
        {translate('popupEditorMoreOptions')}
      </button>
    </div>
  );
}

function MinutesField(props: { minutes: number; onChange: (minutes: number) => void }) {
  return (
    <Stepper
      layout="field"
      value={props.minutes}
      min={EDITOR_MINIMUM_MINUTES}
      max={EDITOR_MAXIMUM_MINUTES}
      step={EDITOR_STEP_MINUTES}
      onChange={props.onChange}
      decrementLabel={translate('popupEditorDecrease')}
      incrementLabel={translate('popupEditorIncrease')}
      formatValue={(value) => translate('popupEditorMinutesValue', [String(value)])}
    />
  );
}

function SaveCancelRow(props: { onSave: () => void; onCancel: () => void }) {
  return (
    <div className="flex gap-2">
      <Button variant="outline" className="h-[34px] flex-1" onClick={props.onCancel}>
        {translate('popupEditorCancel')}
      </Button>
      <Button className="h-[34px] flex-1" onClick={props.onSave}>
        {translate('popupEditorSave')}
      </Button>
    </div>
  );
}

function RemoveLimitButton({ onRemove }: { onRemove: () => void }) {
  return (
    <button
      type="button"
      className={cn(linkClassName, 'text-feedback-danger-text self-center')}
      onClick={onRemove}
    >
      <Trash2Icon className="size-3" aria-hidden="true" />
      {translate('popupEditorRemove')}
    </button>
  );
}

/**
 * The popup's limit editor: the daily minutes of the site through chips and a stepper, Save and
 * Cancel, and "Remove limit" when the site has one. Only the minutes change here; the mode is
 * shown, and everything else lives in the Options page ("More options").
 *
 * @example <LimitEditor site={site} actions={actions} onClose={() => setEditing(false)} />
 */
export function LimitEditor({ site, actions, onClose }: LimitEditorProps) {
  const [minutes, setMinutes] = useState(() => initialEditorMinutes(site));
  const { ruleId } = site;
  if (ruleId === null) return null;
  const finishWith = (done: Promise<boolean>) => void done.then((worked) => worked && onClose());
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs leading-tight font-medium">{translate('popupEditorTitle')}</p>
      <Chips minutes={minutes} onChoose={setMinutes} />
      <MinutesField minutes={minutes} onChange={setMinutes} />
      <Summary site={site} minutes={minutes} />
      <ModeRow site={site} actions={actions} />
      <SaveCancelRow
        onCancel={onClose}
        onSave={() => finishWith(actions.saveAllowance(ruleId, minutes))}
      />
      {site.limit && <RemoveLimitButton onRemove={() => finishWith(actions.removeLimit(ruleId))} />}
    </div>
  );
}
