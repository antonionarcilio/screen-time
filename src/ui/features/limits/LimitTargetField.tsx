import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { FormField, type FormFieldControlProps } from '@/ui/components/FormField';
import { NativeSelect } from '@/ui/components/ui/native-select';
import { listCategoryOptions, listSiteOptions, type TargetOption } from './limit-target-choice';

interface LimitTargetFieldProps {
  rules: readonly MonitoringRule[];
  categories: readonly Category[];
  value: string;
  errorMessage?: string;
  /** Editing keeps the target: a limit is for one site or category for its whole life. */
  locked: boolean;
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

function TargetOptions(props: Pick<LimitTargetFieldProps, 'rules' | 'categories'>) {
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
    <NativeSelect
      {...props.control}
      className="w-full text-[13px]"
      value={props.value}
      disabled={props.locked}
      onChange={(event) => props.onChange(event.target.value)}
    >
      <TargetOptions rules={props.rules} categories={props.categories} />
    </NativeSelect>
  );
}

/** Picks the target from the sites and categories that exist; there is no free-text hostname. */
export function LimitTargetField(props: LimitTargetFieldProps) {
  return (
    <FormField
      label={translate('limitsTargetLabel')}
      error={props.errorMessage}
      className={props.className}
      labelClassName={props.labelClassName}
    >
      {(control) => <TargetSelect {...props} control={control} />}
    </FormField>
  );
}
