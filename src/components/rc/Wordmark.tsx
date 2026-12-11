import { cn } from "cn"

export interface WordmarkProps {
  /** The bang square alone (favicon, mobile header). */
  compact?: boolean
  size?: "md" | "lg"
  className?: string
}

/** The typographic mark: a chamfered volt square holding a "!", then the name in Chakra Petch caps.
 *  Place on bg or surface only. */
export function Wordmark({ compact = false, size = "md", className }: WordmarkProps) {
  const lg = size === "lg"
  return (
    <span role="img" aria-label="Rank Command" className={cn("inline-flex items-center gap-2.5 text-foreground", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "clip-cut-sm grid place-items-center bg-primary font-display leading-none font-bold text-primary-foreground",
          lg ? "size-12 text-[32px]" : "size-7.5 text-xl",
        )}
      >
        !
      </span>
      {compact ? null : (
        <span
          aria-hidden="true"
          className={cn(
            "font-display font-bold tracking-[0.12em] whitespace-nowrap uppercase",
            lg ? "text-[28px] leading-8" : "text-lg leading-5",
          )}
        >
          Rank Command
        </span>
      )}
    </span>
  )
}
