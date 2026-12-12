import { useId, useState } from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/rc/Button"
import { Readout } from "@/components/rc/Readout"
import { useCopy } from "@/hooks/useCopy"

export interface ApiUrlOutputProps {
  /** The URL the bot fetches: {base}/{game}/{scope}/{player}?msg={template}. */
  url: string
  disabled?: boolean
  /** Caption shown while disabled: what's missing. */
  missing?: string
}

/** The raw API URL behind the command, for chatbots the builder doesn't support yet. Collapsed by default so
 *  "Copy command" stays the page's one main action; its copy button is secondary. */
export function ApiUrlOutput({ url, disabled = false, missing }: ApiUrlOutputProps) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const captionId = useId()
  const off = disabled || !url
  const { state: copyState, copy } = useCopy(url)
  const state = off ? "idle" : copyState

  const caption = off
    ? (missing ?? "Finish the steps to get your URL.")
    : state === "failed"
      ? "Your browser blocked copying. Select the URL above and copy it yourself."
      : "Your bot fetches this URL each time someone types the command and posts the reply. The reply is plain text, errors included."

  return (
    <Readout>
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className={cn(
            "flex h-11 w-full cursor-pointer items-center justify-between gap-3 px-4 text-left transition-colors duration-140 ease-out hover:bg-accent",
            open && "border-b",
          )}
        >
          <span className="type-overline text-ink-muted">API URL</span>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs leading-4 whitespace-nowrap text-ink-muted">
            Other chatbots
            <ChevronDown
              aria-hidden="true"
              strokeWidth={1.75}
              strokeLinecap="square"
              className={cn("size-4 transition-transform duration-140 ease-out", open && "rotate-180")}
            />
          </span>
        </button>
      </h2>
      <div id={panelId} hidden={!open}>
        <p className="type-caption px-4 pt-4 text-ink-muted">
          Using a bot that isn't listed? Point any bot that can fetch a URL at this one.
        </p>
        {/* Focusable so keyboard users can scroll a long URL; a named region so the label is allowed. */}
        <pre
          tabIndex={0}
          role="region"
          aria-label="API URL"
          className="type-code-sm max-h-32 overflow-auto p-4 break-all whitespace-pre-wrap text-foreground"
        >
          {off ? <span className="text-ink-faint">Your URL shows up here.</span> : url}
        </pre>
        <div className="flex flex-col gap-2 border-t bg-card p-4">
          <Button
            variant="secondary"
            block
            icon={state === "copied" ? "check" : "copy"}
            disabled={off}
            aria-describedby={captionId}
            onClick={copy}
          >
            {state === "copied" ? "Copied" : "Copy URL"}
          </Button>
          <p id={captionId} className="type-caption text-ink-muted">
            {caption}
          </p>
          <span role="status" className="sr-only">
            {state === "copied" ? "URL copied." : state === "failed" ? "Copying didn't work." : ""}
          </span>
        </div>
      </div>
    </Readout>
  )
}
