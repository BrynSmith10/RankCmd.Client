import { useId, type ComponentProps } from "react"
import { CircleAlert } from "lucide-react"
import { cn } from "cn"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export interface TextFieldProps extends Omit<ComponentProps<"input">, "value" | "onChange" | "placeholder"> {
  /** Name the real thing: "Riot ID", "Chess.com username". */
  label: string
  value: string
  onChange(value: string): void
  /** A realistic example ("nightowl#NA1"), never "Enter username". */
  placeholder?: string
  /** Helper text under the field, in caption. */
  hint?: string
  /** Replaces the hint and marks the field invalid. Say what's wrong and how to fix it. */
  error?: string
  mono?: boolean
  /** Fixed text inside the input, before the value, in ink-muted: "!" for a command name. Not part of the value. */
  prefix?: string
}

/** Labeled text input. Extra input props (name, onBlur, ref) pass through, so a react-hook-form
 *  `Controller` field can be spread onto it. */
export function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  error,
  mono = false,
  prefix,
  id: idProp,
  className,
  ...props
}: TextFieldProps) {
  const autoId = useId()
  const id = idProp ?? autoId
  const hintId = `${id}-hint`
  const errorId = `${id}-error`

  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        {prefix ? (
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-y-0 left-4 flex items-center text-ink-muted",
              mono ? "font-mono text-sm" : "type-body",
            )}
          >
            {prefix}
          </span>
        ) : null}
        <Input
          id={id}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          autoComplete="off"
          spellCheck={false}
          className={cn(mono && "font-mono text-sm", prefix && "pl-6.5")}
          {...props}
        />
      </div>
      {/* The error replaces the hint. It's its own element so role="alert" announces it once when it appears
          (and again if the message changes), not the hint. */}
      {error ? (
        <p id={errorId} role="alert" className="type-caption flex items-center gap-1.5 text-danger">
          <CircleAlert aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} strokeLinecap="square" />
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="type-caption text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
