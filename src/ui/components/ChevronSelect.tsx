import type { ComponentProps } from 'react';
import { ChevronDownIcon } from 'lucide-react';
import { NativeSelect } from '@/ui/components/ui/native-select';
import { cn } from '@/ui/lib/utils';

/**
 * A native select drawn like the prototype's select field: the browser arrow is replaced by a
 * 14px chevron in the muted colour. Still a real `<select>`, so keyboard and screen readers work.
 *
 * @example <ChevronSelect value={mode} onChange={choose}><option value="soft">Soft</option></ChevronSelect>
 */
export function ChevronSelect({ className, ...props }: ComponentProps<'select'>) {
  return (
    <div className="relative flex w-full">
      <NativeSelect {...props} className={cn('w-full appearance-none pr-9', className)} />
      <ChevronDownIcon
        aria-hidden="true"
        className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2"
      />
    </div>
  );
}
