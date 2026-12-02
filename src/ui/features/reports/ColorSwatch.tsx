/** Decorative color square or dot; the name next to it carries the meaning. */
export function ColorSwatch(props: { color: string; round?: boolean }) {
  const shape = props.round === true ? 'rounded-full border' : 'rounded-sm';
  return (
    <span
      aria-hidden="true"
      className={`size-3 shrink-0 ${shape}`}
      style={{ backgroundColor: props.color }}
    />
  );
}
