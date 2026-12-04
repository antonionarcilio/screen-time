import { translate } from '@/platform/translate';
import type { LimitTarget } from '@/schemas/limit';
import type { Category } from '@/schemas/category';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { FormField, type FormFieldControlProps } from '@/ui/components/FormField';
import { ChevronSelect } from '@/ui/components/ChevronSelect';
import { listCategoryOptions, listSiteOptions, type TargetOption } from './limit-target-choice';

interface LimitTargetFieldProps {
  rules: readonly MonitoringRule[];
  categories: readonly Category[];
  value: string;
  errorMessage?: string;
  /** Editing keeps the target: a limit is for one site or category for its whole life. */
  locked: boolean;
  /**
   * Set in the dialogs, where "Apply to" already chose sites or categories: the field then lists
   * only that kind under its own label. Unset, one list holds both kinds (the inline card).
   */
  kind?: LimitTarget['kind'];
  className?: string;
  labelClassName?: string;
  onChange: (choice: string) => void;
}

function OptionGroup({
  labelMessageName,
  options,
}: {
  labelMessageName: string;
  options: TargetOption[];
}) {
  if (options.length === 0) return null;
  return (
    <optgroup label={translate(labelMessageName)}>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </optgroup>
  );
}

const KIND_MESSAGES = {
  rule: { label: 'limitsSiteLabel', placeholder: 'limitsSitePlaceholder' },
  category: { label: 'limitsCategoryLabel', placeholder: 'limitsCategoryPlaceholder' },
} as const;

function KindOptions({ props, kind }: { props: LimitTargetFieldProps; kind: LimitTarget['kind'] }) {
  const options =
    kind === 'rule' ? listSiteOptions(props.rules) : listCategoryOptions(props.categories);
  return (
    <>
      <option value="">{translate(KIND_MESSAGES[kind].placeholder)}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </>
  );
}

function TargetOptions(props: LimitTargetFieldProps) {
  if (props.kind !== undefined) return <KindOptions props={props} kind={props.kind} />;
  return (
    <>
      <option value="">{translate('limitsTargetPlaceholder')}</option>
      <OptionGroup
        labelMessageName="limitsTargetSitesGroup"
        options={listSiteOptions(props.rules)}
      />
      <OptionGroup
        labelMessageName="limitsTargetCategoriesGroup"
        options={listCategoryOptions(props.categories)}
      />
    </>
  );
}

function TargetSelect(props: LimitTargetFieldProps & { control: FormFieldControlProps }) {
  return (
    <ChevronSelect
      {...props.control}
      className="w-full text-[13px]"
      value={props.value}
      disabled={props.locked}
      onChange={(event) => props.onChange(event.target.value)}
    >
      <TargetOptions {...props} />
    </ChevronSelect>
  );
}

/** Picks the target from the sites and categories that exist; there is no free-text hostname. */
export function LimitTargetField(props: LimitTargetFieldProps) {
  return (
    <FormField
      label={translate(props.kind ? KIND_MESSAGES[props.kind].label : 'limitsTargetLabel')}
      error={props.errorMessage}
      className={props.className}
      labelClassName={props.labelClassName}
    >
      {(control) => <TargetSelect {...props} control={control} />}
    </FormField>
  );
}
