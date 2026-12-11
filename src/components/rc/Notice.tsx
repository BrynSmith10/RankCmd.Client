import type { ReactNode } from "react"
import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

export type NoticeTone = "info" | "success" | "warning" | "danger"

export interface NoticeProps {
  tone?: NoticeTone
  /** One or two words, said in the tone: "Player found", "Not found". */
  title: string
  /** What happened and what to do next. */
  children?: ReactNode
  /** Set false when the notice sits inside a parent aria-live region that already announces it, or when
   *  something else announces the same news, so it isn't read twice. */
  live?: boolean
}

const ICONS: Record<NoticeTone, LucideIcon> = {
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleAlert,
  info: Info,
}

/** Inline status inside the step it's about: icon + word + color, never color alone.
 *  `danger` is role="alert"; the other tones are role="status". A role="status" notice that mounts already
 *  filled is often not announced, so put status notices that appear later inside a LiveRegion with live={false}. */
export function Notice({ tone = "info", title, children, live = true }: NoticeProps) {
  const Icon = ICONS[tone]
  return (
    <Alert variant={tone} {...(live ? {} : { role: undefined })}>
      <Icon aria-hidden="true" strokeWidth={1.75} strokeLinecap="square" />
      <AlertTitle>{title}</AlertTitle>
      {children ? <AlertDescription>{children}</AlertDescription> : null}
    </Alert>
  )
}

/** A polite aria-live region that stays in the DOM, so whatever is put in it later gets announced.
 *  Made for a flex column with gap-4: it takes no space while empty (or holding only sr-only text). */
export function LiveRegion({ children }: { children?: ReactNode }) {
  return (
    <div aria-live="polite" className="-mt-4 *:mt-4">
      {children}
    </div>
  )
}
