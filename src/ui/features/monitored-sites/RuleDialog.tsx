import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import type { MonitoringRule, MonitoringRuleDraft } from '@/schemas/monitoring-rule';
import { addMonitoringRule, updateMonitoringRule } from '@/storage/monitoring-rule-repository';
import { Button } from '@/ui/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/ui/dialog';
import { RuleForm } from './RuleForm';
import { PROTOTYPE_BUTTON_CLASS_NAME } from './field-classes';

const NEW_RULE_VALUES = { hostnamePattern: '', displayName: '', enabled: true };

interface RuleDialogProps {
  /** The rule being edited; absent when adding a new one. */
  rule?: MonitoringRule;
  rules: readonly MonitoringRule[];
  categories: readonly Category[];
  onClose: () => void;
  onRemove: (rule: MonitoringRule) => void;
}

function RemoveFromEditDialog({ onRemove }: { onRemove: () => void }) {
  return (
    <Button
      type="button"
      variant="ghost"
      className={`text-muted-foreground ${PROTOTYPE_BUTTON_CLASS_NAME}`}
      onClick={onRemove}
    >
      {translate('monitoredSitesRemoveSiteButton')}
    </Button>
  );
}

function RuleDialogHeader({ isEditing }: { isEditing: boolean }) {
  return (
    <DialogHeader>
      <DialogTitle>
        {translate(isEditing ? 'monitoredSitesEditDialogTitle' : 'monitoredSitesAddButton')}
      </DialogTitle>
      <DialogDescription>
        {translate(
          isEditing ? 'monitoredSitesEditDialogDescription' : 'monitoredSitesAddDialogDescription',
        )}
      </DialogDescription>
    </DialogHeader>
  );
}

// Adding and editing differ only in these texts and in what the form submits to.
function dialogMessageNames(isEditing: boolean) {
  return isEditing
    ? {
        submitMessageName: 'monitoredSitesSaveButton',
        enabledHintMessageName: 'monitoredSitesEnabledHintEdit',
      }
    : {
        submitMessageName: 'monitoredSitesAddButton',
        enabledHintMessageName: 'monitoredSitesEnabledHintAdd',
      };
}

const saveRule = (rule: MonitoringRule | undefined, draft: MonitoringRuleDraft) =>
  rule ? updateMonitoringRule(rule.id, draft) : addMonitoringRule(draft);

function RuleDialogForm({ rule, rules, categories, onClose, onRemove }: RuleDialogProps) {
  const save = async (draft: MonitoringRuleDraft) => {
    await saveRule(rule, draft);
    onClose();
  };
  return (
    <RuleForm
      rules={rules}
      categories={categories}
      initialValues={rule ?? NEW_RULE_VALUES}
      ignoredRuleId={rule?.id}
      autofillDisplayName={rule === undefined}
      isHostnameLocked={rule !== undefined}
      {...dialogMessageNames(rule !== undefined)}
      onSubmit={save}
      onCancel={onClose}
      extraAction={rule && <RemoveFromEditDialog onRemove={() => onRemove(rule)} />}
    />
  );
}

// The read-only domain of the edit dialog must not take the initial focus (the browser would
// paint its text selected), so the first editable field gets it instead.
function focusFirstEditableField(event: Event) {
  event.preventDefault();
  (event.target as HTMLElement).querySelector<HTMLElement>('input:not([readonly])')?.focus();
}

/**
 * The dialog that adds a site, or edits one when `rule` is given. Closes itself after saving; the
 * edit variant also offers to remove the site.
 *
 * @example <RuleDialog rules={rules} categories={categories} onClose={close} onRemove={remove} />
 */
export function RuleDialog(props: RuleDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && props.onClose()}>
      <DialogContent className="sm:max-w-[480px]" onOpenAutoFocus={focusFirstEditableField}>
        <RuleDialogHeader isEditing={props.rule !== undefined} />
        <RuleDialogForm {...props} />
      </DialogContent>
    </Dialog>
  );
}
