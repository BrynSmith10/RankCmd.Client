import * as React from "react"
import { cn } from "cn"

/* Square input on surface-raised with a line-strong edge. Focus turns the edge volt; the 2px focus outline
   comes from the theme.css base layer, so there is no ring here. */
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "type-body h-11 w-full min-w-0 rounded-xs border border-input bg-secondary px-4 text-foreground transition-colors duration-140 ease-out placeholder:text-ink-faint hover:bg-accent focus:border-volt disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger",
        className
      )}
      {...props}
    />
  )
}

export { Input }
