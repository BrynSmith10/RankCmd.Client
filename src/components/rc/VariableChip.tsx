import type { MouseEvent } from "react"
import { Plus } from "lucide-react"

import { Badge } from "@/components/ui/badge"

export interface VariableChipProps {
  /** Variable name without braces: "rank". */
  name: string
  /** Called with "{rank}". Omit for a static, non-interactive chip (docs and help text). */
  onInsert?: (token: string) => void
}

/** A mono chip for a template variable. With onInsert it's a button that inserts the variable;
 *  without, a plain label. */
export function VariableChip({ name, onInsert }: VariableChipProps) {
  const token = `{${name}}`
  if (!onInsert) return <Badge variant="variable">{token}</Badge>

  return (
    <Badge variant="variable" asChild>
      <button
        type="button"
        aria-label={`Insert ${token}`}
        // Keep focus (and the caret) in the message box when the chip is clicked.
        onMouseDown={(e: MouseEvent) => e.preventDefault()}
        onClick={() => onInsert(token)}
      >
        <Plus aria-hidden="true" strokeWidth={1.75} strokeLinecap="square" />
        {token}
      </button>
    </Badge>
  )
}
