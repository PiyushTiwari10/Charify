import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const alertVariants = cva(
  "relative grid w-full grid-cols-[0_1fr] gap-y-0.5 rounded-lg px-4 py-3 text-sm ring-1 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-3 [&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-current",
  {
    variants: {
      variant: {
        default:
          "bg-card text-card-foreground ring-foreground/10 [&>svg]:text-muted-foreground",
        info:
          "bg-sky-500/10 text-sky-900 ring-sky-500/20 dark:text-sky-200 dark:bg-sky-500/15 dark:ring-sky-400/20",
        success:
          "bg-emerald-500/10 text-emerald-900 ring-emerald-500/20 dark:text-emerald-200 dark:bg-emerald-500/15 dark:ring-emerald-400/20",
        warning:
          "bg-amber-500/10 text-amber-900 ring-amber-500/20 dark:text-amber-200 dark:bg-amber-500/15 dark:ring-amber-400/20",
        destructive:
          "bg-destructive/10 text-destructive ring-destructive/20 [&>svg]:text-destructive",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
)

function Alert({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        "col-start-2 line-clamp-1 font-medium tracking-tight",
        className,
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
        "col-start-2 grid gap-1 text-sm text-current/80 leading-relaxed [&_p]:leading-relaxed",
        className,
      )}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription }
