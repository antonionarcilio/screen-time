import type { ReactNode } from 'react';

interface SettingRowProps {
  title: string;
  description?: string;
  /** The control on the right: a switch, a stepper, a button. */
  children?: ReactNode;
}

/**
 * One setting: text on the left, its control on the right, a divider below.
 *
 * @example <SettingRow title="Incognito" description="Count private windows"><Switch /></SettingRow>
 */
export function SettingRow({ title, description, children }: SettingRowProps) {
  return (
    <div
      data-slot="setting-row"
      className="flex items-center justify-between gap-4 border-b py-3.5"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-foreground text-[13px] font-medium">{title}</span>
        {description ? <span className="text-muted-foreground text-xs">{description}</span> : null}
      </div>
      {children ? <div className="flex items-center gap-2">{children}</div> : null}
    </div>
  );
}
