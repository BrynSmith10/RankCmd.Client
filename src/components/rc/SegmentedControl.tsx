import { useId, useRef, type KeyboardEvent } from "react"

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

export type SegmentedOption = string | { value: string; label: string }

export interface SegmentedControlProps {
  /** Visible label: "Region" for League of Legends, "Time control" for Chess.com. */
  label?: string
  /** Used only when there is no visible label. */
  "aria-label"?: string
  /** 2–6 short options. Over six, use a Select styled like TextField. */
  options: SegmentedOption[]
  value: string
  onChange(value: string): void
}

const NEXT: Record<string, 1 | -1> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

/** One-of-N segments painted volt when on. Behaves as a radio group: Tab lands on the selected option,
 *  arrow keys move and select (wrapping), and the selection can't be cleared. Radix's own roving focus only
 *  moves focus, so it is turned off and the keys are handled here. */
export function SegmentedControl({ label, "aria-label": ariaLabel, options, value, onChange }: SegmentedControlProps) {
  const labelId = useId()
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const opts = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o))
  const selected = Math.max(0, opts.findIndex((o) => o.value === value))

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const step = NEXT[e.key]
    if (!step) return
    e.preventDefault()
    const n = (i + step + opts.length) % opts.length
    onChange(opts[n].value)
    refs.current[n]?.focus()
  }

  return (
    <div className="flex min-w-0 flex-col gap-2">
      {label ? (
        <span id={labelId} className="type-label text-ink-muted">
          {label}
        </span>
      ) : null}
      <ToggleGroup
        type="single"
        rovingFocus={false}
        spacing={0.5}
        value={opts[selected]?.value ?? ""}
        onValueChange={(v) => v && onChange(v)}
        aria-labelledby={label ? labelId : undefined}
        aria-label={label ? undefined : ariaLabel}
        className="flex-wrap self-start rounded-xs border border-input bg-secondary p-0.75"
      >
        {opts.map((o, i) => (
          <ToggleGroupItem
            key={o.value}
            value={o.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            tabIndex={i === selected ? 0 : -1}
            onKeyDown={(e) => onKeyDown(e, i)}
            className="h-8.5 px-3 text-[13px] leading-4.5 data-[state=on]:hover:bg-primary data-[state=on]:hover:text-primary-foreground"
          >
            {o.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}
