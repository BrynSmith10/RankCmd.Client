import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

/* Square chips and tags (radius-xs). `variable` is the mono {rank} chip; render it as a <button> with asChild
   to make it interactive. The tag variants are display caps: `outline`, `current` (volt edge), `done` (volt-soft).
   Focus uses the theme.css base outline. */
const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1 rounded-xs border whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:shrink-0",
  {
    variants: {
      variant: {
        variable:
          "type-code-sm h-6.5 border-volt-dim bg-volt-soft px-2 text-volt-ink transition-colors duration-120 ease-out [&>svg]:size-3 [button]:cursor-pointer [button]:hover:border-volt",
        outline: "type-overline h-6 border-input px-2 tracking-widest text-ink-muted [&>svg]:size-3.5",
        current: "type-overline h-6 border-volt px-2 tracking-widest text-volt-ink [&>svg]:size-3.5",
        done: "type-overline h-6 border-transparent bg-volt-soft px-2 tracking-widest text-volt-ink [&>svg]:size-3.5",
      },
    },
    defaultVariants: {
      variant: "outline",
    },
  }
)

function Badge({
  className,
  variant = "outline",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
