import { useId, type ReactNode } from "react"
import { Check } from "lucide-react"
import { cn } from "cn"

import { Badge } from "@/components/ui/badge"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export type StepStatus = "idle" | "active" | "done"

export interface StepCardProps {
  step: number
  /** Short and imperative: "Pick your game", "Enter your player". */
  title: string
  /** Overline text after "//": "Game", "Player", "Chatbot", "Message". Without it the overline reads "Step 01". */
  kicker?: string
  description?: string
  /** `active` for the first incomplete step, `done` for completed ones. Only guides the eye: every step stays open. */
  status?: StepStatus
  className?: string
  children: ReactNode
}

const NUMERAL: Record<StepStatus, string> = {
  idle: "text-ink-faint",
  active: "text-volt-ink",
  done: "text-ink-muted",
}

/** One builder step: a square bracketed panel with a two-digit numeral, a "// kicker" overline and a title.
 *  The current step's brackets and numeral go volt. Never put a primary button in a step. */
export function StepCard({ step, title, kicker, description, status = "idle", className, children }: StepCardProps) {
  const titleId = useId()
  const num = String(step).padStart(2, "0")

  return (
    <Card asChild className={cn("brackets", status === "active" && "bracket-volt", className)}>
      <section aria-labelledby={titleId} aria-current={status === "active" ? "step" : undefined} data-status={status}>
        <CardHeader className="mb-5">
          <span aria-hidden="true" className={cn("type-numeral transition-colors duration-160 ease-out", NUMERAL[status])}>
            {num}
          </span>
          <div className="min-w-0 flex-1">
            <p className="type-overline text-ink-muted">{kicker ? `// ${kicker}` : `Step ${num}`}</p>
            <CardTitle asChild className="mt-0.5">
              <h2 id={titleId}>{title}</h2>
            </CardTitle>
            {description ? <CardDescription className="mt-1">{description}</CardDescription> : null}
          </div>
          {status === "idle" ? null : (
            <CardAction>
              {status === "done" ? (
                <Badge variant="done">
                  <Check aria-hidden="true" strokeWidth={1.75} strokeLinecap="square" />
                  Done
                </Badge>
              ) : (
                <Badge variant="current">Current</Badge>
              )}
            </CardAction>
          )}
        </CardHeader>
        <CardContent>{children}</CardContent>
      </section>
    </Card>
  )
}
