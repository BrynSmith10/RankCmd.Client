import { useForm, useWatch, type Resolver, type UseFormReturn } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import type { StepStatus } from "@/components/rc/StepCard"
import { DEFAULT_COMMAND_NAME, NIGHTBOT, findBot } from "@/lib/bots"
import { liveValues } from "@/lib/api"
import { buildCommand, carryTemplate, isLive, liveVariablesIn, renderTemplate, valueUrl } from "@/lib/command"
import { LEAGUE_OF_LEGENDS, findGame, type GameId } from "@/lib/games"
import {
  builderSchemas,
  commandNameSchema,
  playerSchema,
  type BuilderOutput,
  type BuilderValues,
} from "@/lib/schema"

import { usePlayerCheck } from "./usePlayerCheck"

export type BuilderForm = UseFormReturn<BuilderValues, unknown, BuilderOutput>

const DEFAULTS: BuilderValues = {
  game: LEAGUE_OF_LEGENDS.id,
  player: "",
  scope: LEAGUE_OF_LEGENDS.scopes[0],
  queue: LEAGUE_OF_LEGENDS.queues[0].id,
  bot: NIGHTBOT.id,
  template: LEAGUE_OF_LEGENDS.presets[0].template,
  commandName: DEFAULT_COMMAND_NAME,
}

/** Validates with the selected game's schema. */
const resolver: Resolver<BuilderValues, unknown, BuilderOutput> = (values, context, options) =>
  zodResolver(builderSchemas[values.game])(values, context, options)

/** The builder's form and everything worked out from it: step status, the preview reply, the command and its
 *  length, the API URLs and the "Check player" lookup. The page only lays these out. */
export function useBuilder() {
  const form: BuilderForm = useForm<BuilderValues, unknown, BuilderOutput>({
    defaultValues: DEFAULTS,
    resolver,
    // Errors show once the player leaves the field, then update as they type.
    mode: "onTouched",
  })
  const values = useWatch({ control: form.control }) as BuilderValues
  const game = findGame(values.game)
  const bot = findBot(values.bot)

  const player = playerSchema(game).safeParse(values.player)
  const playerOk = player.success
  const validPlayer = playerOk ? player.data : undefined
  const templateOk = values.template.trim().length > 0
  const commandName = commandNameSchema.safeParse(values.commandName)
  const commandNameOk = commandName.success
  const parsed = builderSchemas[game.id].safeParse(values)
  const ready = parsed.success

  const missing = !values.player.trim()
    ? `Add your ${game.idLabel} to get your command.`
    : !playerOk
      ? `Fix your ${game.idLabel} to get your command.`
      : !commandNameOk
        ? "Fix the command name to get your command."
        : "Write a message to get your command."

  // Every step stays open; status only guides the eye to the first unfinished one.
  const done = [true, playerOk, true, templateOk && commandNameOk]
  const firstOpen = done.indexOf(false)
  const stepStatus = (i: number): StepStatus => (done[i] ? "done" : i === firstOpen ? "active" : "idle")

  const lookup = usePlayerCheck(game, values.scope, values.queue, validPlayer)

  // Once the player is found, {player} is their name as Riot or Chess.com writes it, in the preview and the command.
  const previewPlayer = lookup.foundName ?? validPlayer ?? ""
  // The reply as the bot will post it: the player's real numbers once found, sample numbers for any they don't
  // have (not rated) or before the check.
  const real = lookup.check?.status === "found" ? liveValues(lookup.check) : {}
  const reply = renderTemplate(values.template, game, values.scope, previewPlayer, real)
  const replyIsLive =
    lookup.check?.status === "found" && liveVariablesIn(values.template, game).every((v) => Object.hasOwn(real, v))

  const command = parsed.success ? buildCommand({ ...parsed.data, game, bot, playerName: lookup.foundName }) : ""
  // The streamer pastes the whole command, URLs included, into chat, so the limit counts that line. Until the
  // player is valid, it's measured with the placeholder player.
  const commandLength = (
    command ||
    buildCommand({
      game,
      bot,
      scope: values.scope,
      queue: values.queue,
      player: validPlayer,
      template: values.template,
      commandName: commandNameOk ? commandName.data : undefined,
    })
  ).length
  const over = commandLength > bot.limit

  // One URL per live value, for bots the builder doesn't support yet.
  const liveVars = game.variables.filter((v) => isLive(game, v))
  const apiUrls = liveVars.map((variable) => ({
    variable,
    url: parsed.success ? valueUrl(game, parsed.data.scope, parsed.data.player, variable, parsed.data.queue) : "",
  }))

  function pickGame(id: GameId) {
    if (id === game.id) return
    const to = findGame(id)
    lookup.cancel()
    // The ID formats differ, so the player is cleared. A preset becomes the same preset for the new game.
    form.reset({
      game: to.id,
      player: "",
      scope: to.scopes[0],
      queue: to.queues[0]?.id ?? "",
      bot: values.bot,
      template: carryTemplate(values.template, game, to),
      // The name is the streamer's own, so it stays as written.
      commandName: values.commandName,
    })
  }

  return {
    form,
    values,
    game,
    bot,
    /** The player as the command will use it, or "" until it's valid. */
    player: validPlayer ?? "",
    playerOk,
    stepStatus,
    ready,
    missing,
    reply,
    /** True when every number in the reply is the player's real one, not sample data. */
    replyIsLive,
    /** What viewers type, e.g. "!rank". */
    chatTrigger: `!${commandNameOk ? commandName.data : DEFAULT_COMMAND_NAME}`,
    keyword: bot.keyword(parsed.success ? parsed.data.commandName : undefined),
    command,
    commandLength,
    over,
    apiUrls,
    check: lookup.check,
    checking: lookup.checking,
    runCheck: lookup.run,
    pickGame,
  }
}
