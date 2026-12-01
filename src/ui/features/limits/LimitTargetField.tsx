import { useId } from 'react';
import { translate } from '@/platform/translate';
import type { Category } from '@/schemas/category';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { Label } from '@/ui/components/ui/label';
import { NativeSelect } from '@/ui/components/ui/native-select';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { listCategoryOptions, listSiteOptions, type TargetOption } from './limit-target-choice';

interface LimitTargetFieldProps {
  rules: readonly MonitoringRule[];
  categories: readonly Category[];
  value: string;
  errorMessage?: string;
  /** Editing keeps the target: a limit is for one site or category for its whole life. */
  locked: boolean;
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

/** Picks the target from the sites and categories that exist; there is no free-text hostname. */
export function LimitTargetField(props: LimitTargetFieldProps) {
  const selectId = useId();
  const errorId = `${selectId}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={selectId}>{translate('limitsTargetLabel')}</Label>
      <NativeSelect
        id={selectId}
        value={props.value}
        disabled={props.locked}
        aria-invalid={props.errorMessage !== undefined}
        aria-describedby={props.errorMessage ? errorId : undefined}
        onChange={(event) => props.onChange(event.target.value)}
      >
        <TargetOptions rules={props.rules} categories={props.categories} />
      </NativeSelect>
      <FieldError id={errorId} message={props.errorMessage} />
    </div>
  );
}
