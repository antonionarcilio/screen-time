import {
  CircleCheckIcon,
  CircleXIcon,
  Loader2Icon,
  TriangleAlertIcon,
} from "lucide-react"
import { Toaster as Sonner, type ToasterProps } from "sonner"

// Class names shared with the gallery, which draws the toast tones in a frame instead of
// mounting a fixed-position viewport. Tones follow the Toast variants of prumo.pen.
const toastClassNames = {
  toast:
    "group/toast flex w-[400px] items-start gap-3 rounded-lg border bg-popover p-3.5 text-popover-foreground shadow-[0_8px_24px_rgb(31_41_55/0.15)]",
  title: "text-[13px] font-semibold text-foreground",
  description: "text-xs text-muted-foreground",
  success: "[&_[data-icon]]:text-accent",
  error: "[&_[data-icon]]:text-destructive",
  warning: "[&_[data-icon]]:text-feedback-warning-text",
}

const toastIcons = {
  success: <CircleCheckIcon className="size-[18px]" />,
  error: <CircleXIcon className="size-[18px]" />,
  warning: <TriangleAlertIcon className="size-[18px]" />,
  loading: <Loader2Icon className="size-[18px] animate-spin" />,
}

// The theme is a prop (default "system") because the extension applies the dark class itself.
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      icons={toastIcons}
      toastOptions={{ unstyled: true, classNames: toastClassNames }}
      {...props}
    />
  )
}

export { Toaster, toastClassNames, toastIcons }
