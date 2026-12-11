import { useId, type ComponentProps } from "react"
import { cn } from "cn"
import { RadioGroup as RadioGroupPrimitive } from "radix-ui"

import { RadioGroup } from "@/components/ui/radio-group"
import { useArrowSelect } from "@/hooks/useArrowSelect"
import type { Bot, BotId } from "@/lib/bots"

export interface BotOptionGroupProps extends Omit<ComponentProps<typeof RadioGroup>, "value" | "onValueChange"> {
  /** The selected bot's id. */
  value: BotId
  onValueChange(id: BotId): void
}

/** The chatbot list: a Radix radio group stacked with a space-2 gap. Arrow keys move and select. */
export function BotOptionGroup({ value, onValueChange, className, ...props }: BotOptionGroupProps) {
  const arrowSelect = useArrowSelect<BotId>(onValueChange)
  return (
    <RadioGroup
      value={value}
      onValueChange={(v) => onValueChange(v as BotId)}
      className={cn("flex flex-col gap-2", className)}
      {...arrowSelect}
      {...props}
    />
  )
}

export interface BotOptionProps extends Omit<ComponentProps<typeof RadioGroupPrimitive.Item>, "value" | "children"> {
  bot: Bot
}

/** A radio row for one chatbot: diamond radio, name, its URL-fetch syntax and its character limit.
 *  Must sit inside a BotOptionGroup, which owns which row is checked. The row is the radio, named by the
 *  bot's name and described by its syntax and limit. */
export function BotOption({ bot, className, ...props }: BotOptionProps) {
  const id = useId()
  return (
    <RadioGroupPrimitive.Item
      value={bot.id}
      aria-labelledby={`${id}-name`}
      aria-describedby={`${id}-syntax ${id}-limit`}
      className={cn(
        "group/bot flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-xs border bg-secondary px-4 py-3 text-left text-foreground transition-colors duration-140 ease-out",
        "hover:not-data-[state=checked]:border-input hover:not-data-[state=checked]:bg-accent data-[state=checked]:border-volt data-[state=checked]:bg-volt-soft",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {/* Diamond radio: a 14px square turned 45°, with a 6px volt square inside while checked. */}
      <span
        aria-hidden="true"
        className="mx-0.5 grid size-3.5 shrink-0 rotate-45 place-items-center border border-input transition-colors duration-140 ease-out group-data-[state=checked]/bot:border-volt"
      >
        <RadioGroupPrimitive.Indicator className="size-1.5 bg-primary" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span id={`${id}-name`} className="type-body-strong">
          {bot.name}
        </span>
        <span
          id={`${id}-syntax`}
          className="type-code-sm truncate text-ink-muted transition-colors duration-140 ease-out group-data-[state=checked]/bot:text-volt-ink"
        >
          {bot.syntax}
        </span>
      </span>
      <span id={`${id}-limit`} className="font-mono text-xs leading-4 whitespace-nowrap text-ink-muted">
        {`${bot.limit} chars`}
      </span>
    </RadioGroupPrimitive.Item>
  )
}
