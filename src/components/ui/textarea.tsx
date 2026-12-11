import * as React from "react"
import { cn } from "cn"

/* Mono textarea on surface-sunken (it holds what the bot will post). Square, line-strong edge that turns volt
   on focus; the 2px focus outline comes from the theme.css base layer, so there is no ring here. */
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "type-code block min-h-26 w-full resize-y rounded-xs border border-input bg-surface-sunken px-4 py-3 text-foreground transition-colors duration-140 ease-out placeholder:text-ink-faint focus:border-volt disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
