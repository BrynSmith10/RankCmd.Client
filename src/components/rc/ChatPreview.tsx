import { Readout, ReadoutHead } from "@/components/rc/Readout"

export interface ChatPreviewProps {
  botName: string
  /** The message as the bot will post it, with sample data. */
  reply: string
  trigger?: string
  viewer?: string
  /** Swaps the reply for a skeleton bar, e.g. while the player is being checked. */
  loading?: boolean
}

const TIME = "21:04"

/** How the command will look in chat: a viewer types the trigger, the bot replies with the filled message.
 *  Generic chat on purpose: no Twitch badges, logos or layout. The reply fades in once each time it changes. */
export function ChatPreview({ botName, reply, trigger = "!rank", viewer = "lurker_42", loading = false }: ChatPreviewProps) {
  return (
    <Readout>
      <ReadoutHead title="Chat preview" status="Sample data" />
      <div aria-live="polite" className="flex min-h-33 flex-col justify-end gap-2 p-4">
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

function Time() {
  return <span className="mr-2 font-mono text-xs/5 text-ink-faint">{TIME}</span>
}
