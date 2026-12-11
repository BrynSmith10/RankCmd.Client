import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

/* Inline status: icon in column 1, title + description in column 2. Each tone colors the edge, the soft fill,
   the icon and the title; the description stays ink. Pass role="status" for anything that isn't an error. */
const alertVariants = cva(
  "group/alert relative grid w-full gap-0.5 rounded-xs border px-4 py-3 text-left text-foreground has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-3 *:[svg]:row-span-2 *:[svg]:mt-px *:[svg]:size-4.5",
  {
    variants: {
      variant: {
        info: "border-input bg-secondary *:[svg]:text-ink-muted",
        success: "border-success bg-success-soft *:[svg]:text-success *:data-[slot=alert-title]:text-success",
        warning: "border-warning bg-warning-soft *:[svg]:text-warning *:data-[slot=alert-title]:text-warning",
        danger: "border-danger bg-danger-soft *:[svg]:text-danger *:data-[slot=alert-title]:text-danger",
      },
    },
    defaultVariants: {
      variant: "info",
    },
  }
)

function Alert({
  className,
  variant = "info",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      role={variant === "danger" ? "alert" : "status"}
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
        "font-display text-[13px] leading-4.5 font-bold tracking-widest uppercase group-has-[>svg]/alert:col-start-2",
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
        "text-sm wrap-anywhere text-foreground group-has-[>svg]/alert:col-start-2 [&_p:not(:last-child)]:mb-4",
        className
      )}
      {...props}
    />
  )
}

function AlertAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-action"
      className={cn("absolute top-3 right-3", className)}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription, AlertAction }
