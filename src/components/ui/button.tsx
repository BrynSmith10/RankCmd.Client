import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

/* Rank Command buttons are chamfered: `chamfer` paints the edge (::before) and fill (::after) as two clipped
   layers behind the label, so the button itself stays unclipped and its focus outline (theme.css base) shows in full.
   Colors come from cut-fill-* / cut-edge-*; hover moves the fill one step. */
const buttonVariants = cva(
  "chamfer type-button inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap transition-colors duration-140 ease-out select-none disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary:
          "cut-fill-primary cut-edge-primary text-primary-foreground hover:not-disabled:not-aria-disabled:cut-fill-volt-hover hover:not-disabled:not-aria-disabled:cut-edge-volt-hover",
        secondary:
          "cut-fill-secondary cut-edge-input text-secondary-foreground hover:not-disabled:not-aria-disabled:cut-fill-accent hover:not-disabled:not-aria-disabled:cut-edge-ink-muted",
        ghost:
          "[--cut-edge:transparent] [--cut-fill:transparent] text-ink-muted hover:not-disabled:not-aria-disabled:cut-fill-accent hover:not-disabled:not-aria-disabled:text-accent-foreground",
        danger:
          "cut-fill-danger-soft cut-edge-danger text-danger hover:not-disabled:not-aria-disabled:cut-fill-danger hover:not-disabled:not-aria-disabled:text-on-danger",
      },
      size: {
        sm: "cut-sm h-8 px-3 text-xs tracking-[0.08em]",
        md: "cut-sm h-10 px-5",
        lg: "cut-md h-12 px-6 text-base",
      },
    },
    defaultVariants: {
      variant: "secondary",
      size: "md",
    },
  }
)

function Button({
  className,
  variant = "secondary",
  size = "md",
  asChild = false,
  type = "button",
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      type={asChild ? undefined : type}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
