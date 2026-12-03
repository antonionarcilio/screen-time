import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/ui/lib/utils"

// Tones follow the Alert variants of prumo.pen (info, danger, warning).
const alertVariants = cva(
  "relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-md px-3 py-3 text-xs has-[>svg]:grid-cols-[calc(var(--spacing)*4)_1fr] has-[>svg]:gap-x-2.5 [&>svg]:size-4 [&>svg]:text-current",
  {
    variants: {
      tone: {
        info: "bg-muted text-foreground [&>svg]:text-muted-foreground",
        danger: "bg-feedback-danger-surface text-feedback-danger-text",
        warning: "bg-feedback-warning-surface text-feedback-warning-text",
      },
    },
    defaultVariants: {
      tone: "info",
    },
  }
)

function Alert({
  className,
  tone,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ tone }), className)}
      {...props}
    />
  )
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        "col-start-2 min-h-4 font-semibold tracking-tight",
        className
      )}
      {...props}
    />
  )
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "col-start-2 grid justify-items-start gap-1 text-xs leading-snug [&_p]:leading-snug",
        className
      )}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription }
