import { Controller } from "react-hook-form"

import { StepCard, type StepStatus } from "@/components/rc/StepCard"
import { TemplateEditor, UnknownVariablesNotice } from "@/components/rc/TemplateEditor"
import { TextField } from "@/components/rc/TextField"
import { DEFAULT_COMMAND_NAME, type Bot } from "@/lib/bots"
import { isLive } from "@/lib/command"
import type { Game } from "@/lib/games"
import { COMMAND_NAME_MAX, commandNameSchema } from "@/lib/schema"

import type { BuilderForm } from "./useBuilder"

const LIST = new Intl.ListFormat("en", { type: "conjunction" })

/** Room past the limit so an over-long paste shows the "too long" error instead of being silently cut. */
const COMMAND_NAME_INPUT_MAX = COMMAND_NAME_MAX + 10

interface CommandStepProps {
  form: BuilderForm
  game: Game
  bot: Bot
  scope: string
  template: string
  status: StepStatus
  /** The whole add-command line's length, URLs included. */
  commandLength: number
}

/** Step 4: the command name and the message. */
export function CommandStep({ form, game, bot, scope, template, status, commandLength }: CommandStepProps) {
  const { control, setValue } = form
  const liveVars = game.variables.filter((v) => isLive(game, v))

  return (
    <StepCard
      step={4}
      kicker="Command"
      title="Write the command"
      description={`Name it and make it yours. ${LIST.format(liveVars.map((v) => `{${v}}`))} ${liveVars.length > 1 ? "fill" : "fills"} in each time someone types the command. The count includes the URLs.`}
      status={status}
    >
      <Controller
        name="commandName"
        control={control}
        render={({ field, fieldState }) => (
          <TextField
            {...field}
            // The "!" is drawn in the field, so a typed or pasted one is dropped.
            onChange={(v) => field.onChange(v.replace(/^\s*!+/, ""))}
            onBlur={() => {
              field.onBlur()
              const r = commandNameSchema.safeParse(field.value)
              if (r.success && r.data !== field.value) setValue("commandName", r.data, { shouldValidate: true })
            }}
            label="Command name"
            prefix="!"
            placeholder={DEFAULT_COMMAND_NAME}
            hint={`What viewers type. Playing more than one game? Give each its own, like !${commandNameExample(game, scope)}.`}
            error={fieldState.error?.message}
            mono
            required
            maxLength={COMMAND_NAME_INPUT_MAX}
            className="mb-6"
          />
        )}
      />
      <Controller
        name="template"
        control={control}
        render={({ field }) => (
          <TemplateEditor
            value={field.value}
            onChange={field.onChange}
            limit={bot.limit}
            renderedLength={commandLength}
            variables={game.variables}
            presets={game.presets}
            onReset={() => setValue("template", game.presets[0].template)}
          />
        )}
      />
      <UnknownVariablesNotice template={template} game={game} />
    </StepCard>
  )
}

/** A per-game name to suggest: "lolrank" for League of Legends, "blitzrating" for Chess.com Blitz.
 *  Chess.com reports a rating, not a rank. */
function commandNameExample(game: Game, scope: string): string {
  return game.id === "lol" ? "lolrank" : `${scope.toLowerCase()}rating`
}
