import { useId, useLayoutEffect, useRef } from "react"
import { TriangleAlert } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/rc/Button"
import { LiveRegion, Notice } from "@/components/rc/Notice"
import { VariableChip } from "@/components/rc/VariableChip"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { unknownVariables } from "@/lib/command"
import { GAMES, type Game, type Preset } from "@/lib/games"

export interface TemplateEditorProps {
  value: string
  onChange(value: string): void
  /** The selected bot's character limit: Twitch's 500-character chat line. */
  limit: number
  /** Length of the whole add-command line, URLs included, which is what the limit counts.
   *  Falls back to the template's own length. */
  renderedLength?: number
  label?: string
  /** Defaults to the first game's. Pass the selected game's variables and presets. */
  variables?: readonly string[]
  presets?: readonly Preset[]
  /** Shows a Reset button when given. */
  onReset?: () => void
}

type CountState = "ok" | "near" | "over"

function countState(length: number, limit: number): CountState {
  if (length > limit) return "over"
  if (length > limit * 0.9) return "near"
  return "ok"
}

/** The message editor: the game's variable chips, a mono textarea, the game's presets and a counter of the
 *  whole command line against the bot's limit. Chips insert at the caret and keep focus in the textarea; presets
 *  replace the whole message. Going over the limit never blocks: the output panel warns instead. */
export function TemplateEditor({
  value,
  onChange,
  limit,
  renderedLength,
  label = "Message",
  variables = GAMES[0].variables,
  presets = GAMES[0].presets,
  onReset,
}: TemplateEditorProps) {
  const id = useId()
  const countId = `${id}-count`
  const textarea = useRef<HTMLTextAreaElement>(null)
  // Where the caret should land once an inserted variable has rendered.
  const pendingCaret = useRef<number | null>(null)
  // Until the user has been in the box, its selection is meaningless (0), so chips append instead.
  const touched = useRef(false)

  const length = renderedLength ?? value.length
  const state = countState(length, limit)

  useLayoutEffect(() => {
    const el = textarea.current
    const caret = pendingCaret.current
    if (!el || caret === null) return
    pendingCaret.current = null
    el.focus()
    el.setSelectionRange(caret, caret)
  }, [value])

  function insert(token: string) {
    const el = textarea.current
    const start = el && touched.current ? el.selectionStart : value.length
    const end = el && touched.current ? el.selectionEnd : value.length
    pendingCaret.current = start + token.length
    onChange(value.slice(0, start) + token + value.slice(end))
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        <span
          id={countId}
          className={cn(
            "type-code-sm inline-flex items-center gap-1 tabular-nums transition-colors duration-140 ease-out",
            state === "ok" && "text-ink-muted",
            state === "near" && "text-warning",
            state === "over" && "text-danger",
          )}
        >
          {state === "over" ? (
            <TriangleAlert aria-hidden="true" className="size-3.5 self-center" strokeWidth={1.75} strokeLinecap="square" />
          ) : null}
          <span className="sr-only">Command length in characters: </span>
          {`${length} / ${limit}`}
          {state === "over" ? " · over limit" : null}
        </span>
        {/* Announce crossing a threshold once, not every keystroke. */}
        <span className="sr-only" aria-live="polite">
          {state === "near" ? `Close to the ${limit} character limit.` : null}
          {state === "over" ? `Over the ${limit} character limit. The end will be cut off.` : null}
        </span>
      </div>

      <div role="group" aria-label="Insert a variable" className="flex flex-wrap gap-2">
        {variables.map((v) => (
          <VariableChip key={v} name={v} onInsert={insert} />
        ))}
      </div>

      <Textarea
        id={id}
        ref={textarea}
        value={value}
        rows={3}
        spellCheck={false}
        autoComplete="off"
        aria-describedby={countId}
        onFocus={() => {
          touched.current = true
        }}
        onChange={(e) => onChange(e.target.value)}
      />

      <div role="group" aria-labelledby={`${id}-presets`} className="flex flex-wrap items-center gap-2">
        <span id={`${id}-presets`} className="type-overline mr-1 text-ink-muted">
          Presets
        </span>
        {presets.map((p) => (
          <Button key={p.id} variant="ghost" size="sm" icon="spark" onClick={() => onChange(p.template)}>
            {p.label}
          </Button>
        ))}
        {onReset ? (
          <Button variant="ghost" size="sm" icon="reset" onClick={onReset}>
            Reset
          </Button>
        ) : null}
      </div>
    </div>
  )
}

export interface UnknownVariablesNoticeProps {
  template: string
  game: Game
}

const LIST = new Intl.ListFormat("en", { type: "conjunction" })

/** Goes under the TemplateEditor: after a game switch, a custom message may use variables the new game
 *  doesn't have ({rank} on Chess.com). Renders nothing when every variable is known. */
export function UnknownVariablesNotice({ template, game }: UnknownVariablesNoticeProps) {
  const unknown = unknownVariables(template, game)
  const many = unknown.length > 1
  // The region stays mounted so the warning is announced when a game switch brings it up.
  return (
    <LiveRegion>
      {unknown.length > 0 ? (
        <Notice tone="warning" title="Not available" live={false}>
          {`${LIST.format(unknown.map((v) => `{${v}}`))} ${many ? "aren't" : "isn't"} available for ${game.name}. Remove ${many ? "them" : "it"} or pick a preset.`}
        </Notice>
      ) : null}
    </LiveRegion>
  )
}
