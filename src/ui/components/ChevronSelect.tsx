import type { ComponentProps } from 'react';
import { ChevronDownIcon } from 'lucide-react';
import { NativeSelect } from '@/ui/components/ui/native-select';
import { cn } from '@/ui/lib/utils';

interface ChevronSelectProps extends ComponentProps<'select'> {
  /** Sizes the box around the select, for example a fixed width in a toolbar. */
  wrapperClassName?: string;
}

/**
 * A native select drawn like the prototype's: no browser arrow, the chevron of the design at the
 * right, a flat 8px-radius box. It stays a real `<select>`, so keyboard and screen readers work.
 *
 * @example <ChevronSelect aria-label="Category" value={value} onChange={change}><option /></ChevronSelect>
 */
export function ChevronSelect({ className, wrapperClassName, ...props }: ChevronSelectProps) {
  return (
    <div className={cn('relative', wrapperClassName)}>
      <NativeSelect
        className={cn(
          'bg-background h-[34px] w-full min-w-0 appearance-none rounded-[8px] py-0 pr-9 pl-3 text-[13px] shadow-none',
          className,
        )}
        {...props}
      />
      <ChevronDownIcon
        aria-hidden="true"
        className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2"
      />
    </div>
  );
}
