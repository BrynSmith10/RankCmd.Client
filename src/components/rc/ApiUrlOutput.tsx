import { useId, useState } from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/rc/Button"
import { Readout } from "@/components/rc/Readout"
import { useCopy } from "@/hooks/useCopy"

/** One live value and the URL that returns it. */
export interface ValueUrl {
  /** The variable, without braces: "rating". */
  variable: string
  /** {base}/lol/{region}/{gameName}/{tagLine}/solo or {base}/chesscom/{username}/{timeControl}, plus "?peak=true"
   *  for {peak}. */
  url: string
}

export interface ApiUrlOutputProps {
  /** One URL per live variable the game has. */
  urls: readonly ValueUrl[]
  disabled?: boolean
  /** Caption shown while disabled: what's missing. */
  missing?: string
}

/** The raw API URLs behind the command, for chatbots the builder doesn't support yet. Collapsed by default so
 *  "Copy command" stays the page's one main action; its copy buttons are secondary. */
export function ApiUrlOutput({ urls, disabled = false, missing }: ApiUrlOutputProps) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const off = disabled || urls.length === 0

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
          <span className="type-overline text-ink-muted">API URLs</span>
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
        <p className="type-caption p-4 text-ink-muted">
          {off
            ? (missing ?? "Finish the steps to get your URLs.")
            : "Using a bot that isn't listed? Write your message in it and put the bot's URL fetch where each value goes. Each URL returns only that value, as plain text."}
        </p>
        {urls.map((u) => (
          <UrlRow key={u.variable} {...u} disabled={off} />
        ))}
      </div>
    </Readout>
  )
}

function UrlRow({ variable, url, disabled }: ValueUrl & { disabled: boolean }) {
  const captionId = useId()
  const name = `{${variable}}`
  const { state: copyState, copy } = useCopy(url)
  const state = disabled ? "idle" : copyState

  return (
    <div className="border-t">
      <p className="type-code-sm px-4 pt-4 text-volt-ink">{name}</p>
      {/* Focusable so keyboard users can scroll a long URL; a named region so the label is allowed. */}
      <pre
        tabIndex={0}
        role="region"
        aria-label={`URL for ${name}`}
        className="type-code-sm max-h-32 overflow-auto px-4 pt-2 pb-4 break-all whitespace-pre-wrap text-foreground"
      >
        {disabled ? <span className="text-ink-faint">Your URL shows up here.</span> : url}
      </pre>
      <div className="flex flex-col gap-2 border-t bg-card p-4">
        <Button
          variant="secondary"
          block
          icon={state === "copied" ? "check" : "copy"}
          disabled={disabled}
          aria-describedby={state === "failed" ? captionId : undefined}
          onClick={copy}
        >
          {state === "copied" ? "Copied" : `Copy ${name} URL`}
        </Button>
        {state === "failed" ? (
          <p id={captionId} className="type-caption text-ink-muted">
            Your browser blocked copying. Select the URL above and copy it yourself.
          </p>
        ) : null}
        <span role="status" className="sr-only">
          {state === "copied" ? `${name} URL copied.` : state === "failed" ? "Copying didn't work." : ""}
        </span>
      </div>
    </div>
  )
}
