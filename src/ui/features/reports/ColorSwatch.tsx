/** Decorative color dot; the name next to it carries the meaning. */
export function ColorSwatch(props: { color: string }) {
  return (
    <span
      aria-hidden="true"
      className="size-2 shrink-0 rounded-full"
      style={{ backgroundColor: props.color }}
    />
  );
}
