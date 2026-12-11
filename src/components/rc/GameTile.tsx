import { useId, type ComponentProps } from "react"
import { Check } from "lucide-react"
import { cn } from "cn"
import { RadioGroup as RadioGroupPrimitive } from "radix-ui"

import { RadioGroup } from "@/components/ui/radio-group"
import { useArrowSelect } from "@/hooks/useArrowSelect"
import type { Game, GameId } from "@/lib/games"

export interface GameTileGroupProps extends Omit<ComponentProps<typeof RadioGroup>, "value" | "onValueChange"> {
  /** The selected game's id. */
  value: GameId
  onValueChange(id: GameId): void
}

/** The game grid: a Radix radio group, so Tab lands on the selected game and arrow keys move and select.
 *  Two across at every width while there are two games. Go to `lg:grid-cols-3` from five games up. */
export function GameTileGroup({ value, onValueChange, className, ...props }: GameTileGroupProps) {
  const arrowSelect = useArrowSelect<GameId>(onValueChange)
  return (
    <RadioGroup
      value={value}
      onValueChange={(v) => onValueChange(v as GameId)}
      className={cn("grid-cols-2 gap-3", className)}
      {...arrowSelect}
      {...props}
    />
  )
}

export interface GameTileProps extends Omit<ComponentProps<typeof RadioGroupPrimitive.Item>, "value" | "children"> {
  game: Game
  /** Override for the mono line under the name. Defaults to game.meta. */
  meta?: string
}

/** A chamfered tile for one game. Must sit inside a GameTileGroup, which owns which tile is checked.
 *  Checked: a 2px volt edge, a volt monogram and a "Selected" flag. No brand colors or logos: the monogram
 *  slot takes a cleared single-ink logo later. */
export function GameTile({ game, meta, className, ...props }: GameTileProps) {
  const id = useId()
  return (
    <RadioGroupPrimitive.Item
      value={game.id}
      // Named by the game alone; the mono line is the description.
      aria-labelledby={`${id}-name`}
      aria-describedby={`${id}-meta`}
      className={cn(
        "group/tile chamfer cut-md cut-fill-secondary cut-edge-border flex min-h-33 w-full cursor-pointer flex-col items-start justify-between gap-4 p-4 text-left text-foreground",
        "hover:cut-fill-accent hover:not-data-[state=checked]:cut-edge-input data-[state=checked]:cut-edge-2 data-[state=checked]:cut-edge-volt",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className="clip-cut-sm grid size-11 place-items-center bg-surface-sunken font-display text-[15px] font-bold tracking-[0.02em] text-foreground transition-colors duration-140 ease-out group-data-[state=checked]/tile:bg-primary group-data-[state=checked]/tile:text-primary-foreground"
      >
        {game.mono}
      </span>
      <span className="flex flex-col gap-0.5">
        <span id={`${id}-name`} className="font-display text-base leading-5 font-bold tracking-[0.04em] uppercase">
          {game.name}
        </span>
        <span id={`${id}-meta`} className="type-code-sm text-ink-muted">
          {meta ?? game.meta}
        </span>
      </span>
      {/* Rendered only while checked. aria-checked already says it, so the word is for sighted users. */}
      <RadioGroupPrimitive.Indicator
        aria-hidden="true"
        className="absolute top-3 right-3 inline-flex h-5.5 items-center gap-1 rounded-xs bg-primary px-1.5 font-display text-[11px] leading-3.5 font-bold tracking-widest text-primary-foreground uppercase"
      >
        <Check className="size-3" strokeWidth={2.5} strokeLinecap="square" />
        Selected
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  )
}
