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
}

const ICONS: Record<NoticeTone, LucideIcon> = {
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleAlert,
  info: Info,
}

/** Inline status inside the step it's about: icon + word + color, never color alone.
 *  `danger` is role="alert"; the other tones are role="status". */
export function Notice({ tone = "info", title, children }: NoticeProps) {
  const Icon = ICONS[tone]
  return (
    <Alert variant={tone}>
      <Icon aria-hidden="true" strokeWidth={1.75} strokeLinecap="square" />
      <AlertTitle>{title}</AlertTitle>
      {children ? <AlertDescription>{children}</AlertDescription> : null}
    </Alert>
  )
}
