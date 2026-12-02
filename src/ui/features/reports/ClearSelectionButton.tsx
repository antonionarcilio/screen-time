/** Visible "show all" control, rendered only while a linked selection is active. */
export function ClearSelectionButton(props: {
  visible: boolean;
  label: string;
  onClick: () => void;
}) {
  if (!props.visible) return null;
  return (
    <button
      type="button"
      className="text-muted-foreground self-start text-xs underline"
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}
