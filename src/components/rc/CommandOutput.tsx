import { useId } from "react"

import { Button } from "@/components/rc/Button"
import { Readout, ReadoutHead } from "@/components/rc/Readout"
import { useCopy } from "@/hooks/useCopy"
import { splitCommand } from "@/lib/command"

export interface CommandOutputProps {
  command: string
  botName?: string
  /** The bot's add-command keyword ("!commands add !rank"), shown in volt-ink. */
  keyword?: string
  disabled?: boolean
  /** Caption shown while disabled: what's missing ("Add your Riot ID to get your command."). */
  missing?: string
  onCopy?: (command: string) => void
}

/** The generated command in a sunken well (bot keyword in volt-ink) and the page's one primary action.
 *  The command is the whole configuration, so it wraps and scrolls inside the well and is never cut off.
 *  Copying swaps the button to "Copied" with a check for 2s. No toast. */
export function CommandOutput({ command, botName, keyword = "", disabled = false, missing, onCopy }: CommandOutputProps) {
  const captionId = useId()
  const off = disabled || !command
  const { state: copyState, copy } = useCopy(command, onCopy)
  const state = off ? "idle" : copyState
  const { head, tail } = splitCommand(command, keyword)

  const caption = off
    ? (missing ?? "Finish the steps to get your command.")
    : state === "failed"
      ? "Your browser blocked copying. Select the command above and copy it yourself."
      : "Paste it in your Twitch chat as the streamer or a mod."

  return (
    <Readout>
      <ReadoutHead title="Your command" status={botName} />
      {/* Focusable so keyboard users can scroll a long command; a named region so the label is allowed. */}
      <pre
        tabIndex={0}
        role="region"
        aria-label="Your command"
        className="type-code max-h-44 overflow-auto p-4 break-all whitespace-pre-wrap text-foreground"
      >
        {command ? (
          <>
            {head ? <span className="font-semibold text-volt-ink">{head}</span> : null}
            {tail}
          </>
        ) : (
          <span className="text-ink-faint">Your command shows up here.</span>
        )}
      </pre>
      <div className="flex flex-col gap-2 border-t bg-card p-4">
        <Button
          variant="primary"
          size="lg"
          block
          icon={state === "copied" ? "check" : "copy"}
          disabled={off}
          aria-describedby={captionId}
          onClick={copy}
        >
          {state === "copied" ? "Copied" : "Copy command"}
        </Button>
        <p id={captionId} className="type-caption text-ink-muted">
          {caption}
        </p>
        <span role="status" className="sr-only">
          {state === "copied" ? "Command copied." : state === "failed" ? "Copying didn't work." : ""}
        </span>
      </div>
    </Readout>
  )
}
