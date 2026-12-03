/** Title and one-line explanation that open a group of cards of the Reports tab. */
export function ReportSectionHeading(props: { title: string; description: string }) {
  return (
    <header className="flex flex-col gap-1 pt-4">
      <h2 className="text-[22px] leading-7 font-semibold tracking-[-0.2px]">{props.title}</h2>
      <p className="text-muted-foreground text-[13px]">{props.description}</p>
    </header>
  );
}
