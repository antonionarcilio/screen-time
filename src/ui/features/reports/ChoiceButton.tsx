import { Button } from '@/ui/components/ui/button';

/** Toggle-style button: filled and `aria-pressed` while chosen, outlined otherwise. */
export function ChoiceButton(props: { pressed: boolean; label: string; onClick: () => void }) {
  return (
    <Button
      variant={props.pressed ? 'default' : 'outline'}
      aria-pressed={props.pressed}
      onClick={props.onClick}
    >
      {props.label}
    </Button>
  );
}
