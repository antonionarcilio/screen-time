import { translate } from '@/platform/translate';
import { ColorSwatchPicker } from '@/ui/components/ColorSwatchPicker';
import { FieldError } from '@/ui/features/monitored-sites/RuleTextField';
import { cn } from '@/ui/lib/utils';

interface CategoryColorFieldProps {
  colors: readonly string[];
  value: string;
  onChange: (color: string) => void;
  errorMessage?: string;
  /** Small framed swatches (inline card) instead of the larger loose ones (dialogs). */
  framed?: boolean;
  labelClassName?: string;
}

/** The color of a category: a captioned row of swatches. */
export function CategoryColorField(props: CategoryColorFieldProps) {
  const caption = translate('categoriesColorLabel');
  return (
    <div className={cn('flex flex-col', props.framed ? 'gap-1.5' : 'gap-2')}>
      <span className={cn('text-xs leading-none', props.labelClassName)} aria-hidden="true">
        {caption}
      </span>
      <ColorSwatchPicker
        label={caption}
        colors={props.colors}
        value={props.value}
        onChange={props.onChange}
        framed={props.framed}
      />
      <FieldError id="category-color-error" message={props.errorMessage} />
    </div>
  );
}
