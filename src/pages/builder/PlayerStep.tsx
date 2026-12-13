import type { FormEvent } from "react"
import { Controller } from "react-hook-form"

import { Button } from "@/components/rc/Button"
import { SegmentedControl } from "@/components/rc/SegmentedControl"
import { StepCard, type StepStatus } from "@/components/rc/StepCard"
import { TextField } from "@/components/rc/TextField"
import { findQueue, type Game } from "@/lib/games"
import { playerSchema } from "@/lib/schema"

import { CheckResult } from "./CheckResult"
import type { BuilderForm } from "./useBuilder"
import type { Check } from "./usePlayerCheck"

interface PlayerStepProps {
  form: BuilderForm
  game: Game
  scope: string
  /** League of Legends: the ranked queue's id. Ignored for a game without queues. */
  queue: string
  status: StepStatus
  /** The valid player, or "". */
  player: string
  playerOk: boolean
  check: Check | null
  checking: boolean
  /** Runs the lookup for a valid, normalized player. */
  onCheck(player: string): void
}

/** Step 2: the player field, "Check player", the scope control (and the queue control for League of Legends) and the
 *  lookup result. */
export function PlayerStep({ form, game, scope, queue, status, player, playerOk, check, checking, onCheck }: PlayerStepProps) {
  const { control, getValues, setValue, trigger } = form

  async function submit(e: FormEvent) {
    e.preventDefault()
    const r = playerSchema(game).safeParse(getValues("player"))
    if (!r.success) {
      await trigger("player", { shouldFocus: true })
      return
    }
    if (r.data !== getValues("player")) setValue("player", r.data)
    onCheck(r.data)
  }

  return (
    <StepCard
      step={2}
      kicker="Player"
      title="Enter your player"
      description="The command looks this account up every time someone types it."
      status={status}
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid items-start gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <Controller
            name="player"
            control={control}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                label={game.idLabel}
                placeholder={game.placeholder}
                hint={game.idHint}
                error={fieldState.error?.message}
                mono
                required
                onKeyDown={(e) => {
                  // "Check player" is dimmed until the player is valid, so Enter wouldn't submit. Say why instead.
                  if (e.key === "Enter" && !playerOk) {
                    e.preventDefault()
                    void trigger("player")
                  }
                }}
                onBlur={() => {
                  field.onBlur()
                  // Show what the command will use: trimmed, and no leading @ on Chess.com.
                  const r = playerSchema(game).safeParse(field.value)
                  if (r.success && r.data !== field.value) setValue("player", r.data, { shouldValidate: true })
                }}
              />
            )}
          />
          <Button type="submit" loading={checking} disabled={!playerOk} className="h-11 sm:mt-6.5">
            {checking ? "Checking" : "Check player"}
          </Button>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-4">
          <SegmentedControl
            label={game.scopeLabel}
            options={[...game.scopes]}
            value={scope}
            onChange={(v) => setValue("scope", v)}
          />
          {game.queues.length > 0 ? (
            <SegmentedControl
              label="Queue"
              options={game.queues.map((q) => ({ value: q.id, label: q.label }))}
              value={queue}
              onChange={(v) => setValue("queue", v)}
            />
          ) : null}
        </div>

        <CheckResult check={check} game={game} player={player} scope={scope} queue={findQueue(game, queue)?.label ?? ""} />
      </form>
    </StepCard>
  )
}
