import { useEffect, useRef, useState } from "react"

import { Readout, ReadoutHead } from "@/components/rc/Readout"

export interface ChatPreviewProps {
  botName: string
  /** The message as the bot will post it, with sample data or the player's real numbers. */
  reply: string
  /** The reply's numbers are the player's real ones: the header says "Live data" instead of "Sample data". */
  live?: boolean
  trigger?: string
  viewer?: string
  /** Swaps the reply for a skeleton bar, e.g. while the player is being checked. */
  loading?: boolean
}

const TIME = "21:04"

/** How the command will look in chat: a viewer types the trigger, the bot replies with the filled message.
 *  Generic chat on purpose: no Twitch badges, logos or layout. The reply fades in once each time it changes. */
export function ChatPreview({
  botName,
  reply,
  live = false,
  trigger = "!rank",
  viewer = "lurker_42",
  loading = false,
}: ChatPreviewProps) {
  const announcement = useSettledAnnouncement(`${botName} replies: ${reply}`, loading)
  return (
    <Readout>
      <ReadoutHead title="Chat preview" status={live ? "Live data" : "Sample data"} />
      {/* The visible chat isn't live: it changes on every keystroke in the message box. */}
      <span aria-live="polite" className="sr-only">
        {announcement}
      </span>
      <div className="flex min-h-33 flex-col justify-end gap-2 p-4">
        <p className="text-sm wrap-anywhere text-foreground">
          <Time />
          <span className="font-bold text-chat-viewer">{viewer}</span>: {trigger}
        </p>
        {/* Keyed on the reply so each new reply remounts and fades in (tw-animate-css; off under reduced motion). */}
        <p
          key={loading ? "loading" : reply}
          aria-busy={loading || undefined}
          className="animate-in text-sm wrap-anywhere text-foreground duration-200 ease-out fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none"
        >
          <Time />
          <span className="mr-1.5 inline-block rounded-xs bg-surface-hover px-1 align-[1px] font-mono text-[10px] leading-4 font-semibold tracking-[0.06em] text-ink-muted uppercase">
            Bot
          </span>
          <span className="font-bold text-chat-name">{botName}</span>:{" "}
          {loading ? (
            <>
              <span aria-hidden="true" className="inline-block h-3 w-3/5 bg-surface-hover align-[-1px]" />
              <span className="sr-only">Loading the reply</span>
            </>
          ) : (
            reply
          )}
        </p>
      </div>
    </Readout>
  )
}

const SETTLE_MS = 1000

/** What the preview's live region says: the reply, once it has stopped changing for a second, so screen reader
 *  users hear the filled message after they pause typing or switch bot, not on every keystroke. Silent on
 *  first render and while the player is being checked. */
function useSettledAnnouncement(text: string, paused: boolean): string {
  const [announced, setAnnounced] = useState("")
  const settled = useRef(text)
  useEffect(() => {
    if (paused || text === settled.current) return
    const t = setTimeout(() => {
      settled.current = text
      setAnnounced(text)
    }, SETTLE_MS)
    return () => clearTimeout(t)
  }, [text, paused])
  return announced
}

function Time() {
  return <span className="mr-2 font-mono text-xs/5 text-ink-faint">{TIME}</span>
}
