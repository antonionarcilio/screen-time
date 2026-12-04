import type { ComponentProps } from 'react';
import { ChevronDownIcon } from 'lucide-react';
import { NativeSelect } from '@/ui/components/ui/native-select';
import { cn } from '@/ui/lib/utils';

interface ChevronSelectProps extends ComponentProps<'select'> {
  /** Sizes the box around the select, for example a fixed width in a toolbar. */
  wrapperClassName?: string;
}

/**
 * A native select drawn like the prototype's select field: the browser arrow is replaced by a
 * 14px chevron in the muted colour. Still a real `<select>`, so keyboard and screen readers work.
 * Tabs that need a different box (height, radius) pass it in `className`.
 *
 * @example <ChevronSelect value={mode} onChange={choose}><option value="soft">Soft</option></ChevronSelect>
 */
export function ChevronSelect({ className, wrapperClassName, ...props }: ChevronSelectProps) {
  return (
    <div className={cn('relative flex w-full', wrapperClassName)}>
      <NativeSelect {...props} className={cn('w-full appearance-none pr-9', className)} />
      <ChevronDownIcon
        aria-hidden="true"
        className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2"
      />
    </div>
  );
}
