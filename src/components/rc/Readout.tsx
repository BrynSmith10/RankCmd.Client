import type { ComponentProps, ReactNode } from "react"
import { cn } from "cn"

import { Card } from "@/components/ui/card"

/** A sunken output well: "this is what you'll get". Shared by ChatPreview and CommandOutput. */
export function Readout({ className, ...props }: ComponentProps<typeof Card>) {
  return <Card className={cn("min-w-0 gap-0 bg-surface-sunken p-0 max-sm:p-0", className)} {...props} />
}

/** 44px header row: an overline on the left, a volt status dot and mono text on the right. */
export function ReadoutHead({ title, status }: { title: string; status?: ReactNode }) {
  return (
    <div className="flex h-11 items-center justify-between gap-3 border-b px-4">
      <span className="type-overline text-ink-muted">{title}</span>
      {status ? (
        <span className="type-code-sm inline-flex items-center gap-1.5 whitespace-nowrap text-ink-muted">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
          {status}
        </span>
      ) : null}
    </div>
  )
}
