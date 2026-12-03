import { RadioGroup } from 'radix-ui';
import { cn } from '@/ui/lib/utils';

interface ColorSwatchPickerProps {
  /** Accessible name of the group. */
  label: string;
  colors: readonly string[];
  value: string;
  onChange: (color: string) => void;
  /** Small swatches inside a bordered frame (inline forms) instead of loose, larger ones (dialogs). */
  framed?: boolean;
  className?: string;
}

// A stored color outside the palette (an older, free-form pick) must stay visible and selected.
function withCurrentColor(colors: readonly string[], value: string): string[] {
  return colors.includes(value) ? [...colors] : [...colors, value];
}

function Swatch({ color, framed }: { color: string; framed: boolean }) {
  return (
    <RadioGroup.Item
      value={color}
      aria-label={color}
      style={{ backgroundColor: color }}
      className={cn(
        'focus-visible:ring-ring/50 shrink-0 rounded-full outline-none focus-visible:ring-[3px]',
        framed ? 'size-[18px]' : 'size-6',
        'data-[state=checked]:ring-foreground data-[state=checked]:ring-2',
      )}
    />
  );
}

/**
 * Row of round color swatches, one selectable at a time (arrow keys move the selection).
 *
 * @example <ColorSwatchPicker label="Color" colors={PALETTE} value={color} onChange={setColor} />
 */
export function ColorSwatchPicker(props: ColorSwatchPickerProps) {
  const { label, colors, value, onChange, framed = false, className } = props;
  const frameClassName = 'h-9 gap-2 rounded-md border border-input px-2.5';
  return (
    <RadioGroup.Root
      aria-label={label}
      value={value}
      onValueChange={onChange}
      orientation="horizontal"
      className={cn('flex items-center', framed ? frameClassName : 'gap-2.5', className)}
    >
      {withCurrentColor(colors, value).map((color) => (
        <Swatch key={color} color={color} framed={framed} />
      ))}
    </RadioGroup.Root>
  );
}
