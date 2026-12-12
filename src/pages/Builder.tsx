import { useEffect, useRef, useState, type FormEvent, type RefObject } from "react"
import { Controller, useForm, useWatch, type Resolver } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { cn } from "cn"

import { ApiUrlOutput } from "@/components/rc/ApiUrlOutput"
import { BotOption, BotOptionGroup } from "@/components/rc/BotOption"
import { Button } from "@/components/rc/Button"
import { ChatPreview } from "@/components/rc/ChatPreview"
import { CommandOutput } from "@/components/rc/CommandOutput"
import { GameTile, GameTileGroup } from "@/components/rc/GameTile"
import { LiveRegion, Notice } from "@/components/rc/Notice"
import { SegmentedControl } from "@/components/rc/SegmentedControl"
import { StepCard, type StepStatus } from "@/components/rc/StepCard"
import { TemplateEditor, UnknownVariablesNotice } from "@/components/rc/TemplateEditor"
import { TextField } from "@/components/rc/TextField"
import { Wordmark } from "@/components/rc/Wordmark"
import { useCopy } from "@/hooks/useCopy"
import { lookupPlayer, type LookupResult } from "@/lib/api"
import { BOTS, DEFAULT_COMMAND_NAME, NIGHTBOT, findBot } from "@/lib/bots"
import { buildCommand, carryTemplate, isLive, renderTemplate, valueUrl } from "@/lib/command"
import { GAMES, LEAGUE_OF_LEGENDS, findGame, type Game, type GameId } from "@/lib/games"
import {
  builderSchemas,
  COMMAND_NAME_MAX,
  commandNameSchema,
  playerSchema,
  type BuilderOutput,
  type BuilderValues,
} from "@/lib/schema"

const DEFAULTS: BuilderValues = {
  game: LEAGUE_OF_LEGENDS.id,
  player: "",
  scope: LEAGUE_OF_LEGENDS.scopes[0],
  bot: NIGHTBOT.id,
  template: LEAGUE_OF_LEGENDS.presets[0].template,
  commandName: DEFAULT_COMMAND_NAME,
}

/** Validates with the selected game's schema. */
const resolver: Resolver<BuilderValues, unknown, BuilderOutput> = (values, context, options) =>
  zodResolver(builderSchemas[values.game])(values, context, options)

/** A "Check player" run, tied to the game, scope and player it was for. */
type Check = { key: string } & ({ status: "loading" } | LookupResult)

/** The home page: four steps on the left, the live chat preview and command on the right. */
export default function Builder() {
  const { control, reset, setValue, getValues, trigger } = useForm<BuilderValues, unknown, BuilderOutput>({
    defaultValues: DEFAULTS,
    resolver,
    // Errors show once the player leaves the field, then update as they type.
    mode: "onTouched",
  })
  const values = useWatch({ control }) as BuilderValues
  const game = findGame(values.game)
  const bot = findBot(values.bot)

  const player = playerSchema(game).safeParse(values.player)
  const playerOk = player.success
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
  const status = (i: number): StepStatus => (done[i] ? "done" : i === firstOpen ? "active" : "idle")

  // A check result only applies to the player and scope it was run for.
  const [check, setCheck] = useState<Check | null>(null)
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])
  const checkKey = (p: string) => `${game.id}|${values.scope}|${p}`
  const shown = playerOk && check?.key === checkKey(player.data) ? check : null
  const checking = shown?.status === "loading"

  // Once the player is found, {player} is their name as Riot or Chess.com writes it, in the preview and the command.
  const foundName = shown?.status === "found" ? shown.player : undefined
  const previewPlayer = foundName ?? (playerOk ? player.data : "")
  // The reply as the bot will post it, with sample numbers.
  const reply = renderTemplate(values.template, game, values.scope, previewPlayer)

  const command = parsed.success ? buildCommand({ ...parsed.data, game, bot, playerName: foundName }) : ""
  // The streamer pastes the whole command, URLs included, into chat, so the limit counts that line. Until the
  // player is valid, it's measured with the placeholder player.
  const commandLength = (
    command ||
    buildCommand({
      game,
      bot,
      scope: values.scope,
      player: playerOk ? player.data : undefined,
      template: values.template,
      commandName: commandNameOk ? commandName.data : undefined,
    })
  ).length
  const over = commandLength > bot.limit
  // One URL per live value, for bots the builder doesn't support yet.
  const liveVars = game.variables.filter((v) => isLive(game, v))
  const apiUrls = parsed.success
    ? liveVars.map((variable) => ({ variable, url: valueUrl(game, parsed.data.scope, parsed.data.player, variable) }))
    : liveVars.map((variable) => ({ variable, url: "" }))

  async function onCheck(e: FormEvent) {
    e.preventDefault()
    const r = playerSchema(game).safeParse(getValues("player"))
    if (!r.success) {
      await trigger("player", { shouldFocus: true })
      return
    }
    if (r.data !== getValues("player")) setValue("player", r.data)
    const key = checkKey(r.data)
    abort.current?.abort()
    const ctrl = new AbortController()
    abort.current = ctrl
    setCheck({ key, status: "loading" })
    try {
      setCheck({ key, ...(await lookupPlayer(game, values.scope, r.data, { signal: ctrl.signal })) })
    } catch {
      // Aborted: a newer check or a game switch took over.
    }
  }

  function pickGame(id: GameId) {
    if (id === game.id) return
    const to = findGame(id)
    abort.current?.abort()
    setCheck(null)
    // The ID formats differ, so the player is cleared. A preset becomes the same preset for the new game.
    reset({
      game: to.id,
      player: "",
      scope: to.scopes[0],
      bot: values.bot,
      template: carryTemplate(values.template, game, to),
      // The name is the streamer's own, so it stays as written.
      commandName: values.commandName,
    })
  }

  // Under 640px a Copy bar sticks to the bottom once the command is valid, until the real Copy button is on screen.
  const outputRef = useRef<HTMLDivElement>(null)
  const outputInView = useInView(outputRef, "0px 0px -80px 0px")
  const showCopyBar = ready && !outputInView

  return (
    <div className={cn("min-h-svh", showCopyBar && "max-sm:pb-20")}>
      <header className="h-16 border-b bg-card">
        <div className="mx-auto flex h-full max-w-300 items-center px-6 max-sm:px-4">
          <Wordmark className="max-sm:hidden" />
          <Wordmark compact className="sm:hidden" />
        </div>
      </header>

      <main className="grid-bg">
        <section className="mx-auto max-w-300 px-6 pt-16 pb-12 max-sm:px-4 max-sm:pt-12 max-sm:pb-8">
          <p className="type-overline text-ink-muted">Twitch chat commands // Free</p>
          <h1 className="type-display-xl mt-3 mb-4 text-foreground max-sm:type-display">
            Your rank, in chat<span className="text-volt-ink">.</span>
          </h1>
          <p className="type-body-lg max-w-140 text-ink-muted">
            Pick a game, enter your player, choose your chatbot. Get one line to paste into chat.
          </p>
        </section>

        <div className="mx-auto grid max-w-300 items-start gap-8 px-6 pb-16 max-sm:px-4 max-sm:pb-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div className="flex min-w-0 flex-col gap-6">
            <StepCard step={1} kicker="Game" title="Pick your game" status={status(0)}>
              <GameTileGroup value={game.id} onValueChange={pickGame} aria-label="Game">
                {GAMES.map((g) => (
                  <GameTile key={g.id} game={g} />
                ))}
              </GameTileGroup>
            </StepCard>

            <StepCard
              step={2}
              kicker="Player"
              title="Enter your player"
              description="The command looks this account up every time someone types it."
              status={status(1)}
            >
              <form noValidate onSubmit={onCheck} className="flex flex-col gap-4">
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

                <SegmentedControl
                  label={game.scopeLabel}
                  options={[...game.scopes]}
                  value={values.scope}
                  onChange={(v) => setValue("scope", v)}
                />

                <CheckResult check={shown} game={game} player={playerOk ? player.data : ""} scope={values.scope} />
              </form>
            </StepCard>

            <StepCard
              step={3}
              kicker="Chatbot"
              title="Choose your chatbot"
              description="Pick the bot that already runs in your chat."
              status={status(2)}
            >
              <BotOptionGroup value={bot.id} onValueChange={(id) => setValue("bot", id)} aria-label="Chatbot">
                {BOTS.map((b) => (
                  <BotOption key={b.id} bot={b} />
                ))}
              </BotOptionGroup>
            </StepCard>

            <StepCard
              step={4}
              kicker="Command"
              title="Write the command"
              description={`Name it and make it yours. ${LIST.format(liveVars.map((v) => `{${v}}`))} ${liveVars.length > 1 ? "fill" : "fills"} in each time someone types the command. The count includes the URLs.`}
              status={status(3)}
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
                    hint={`What viewers type. Playing more than one game? Give each its own, like !${commandNameExample(game, values.scope)}.`}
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
              <UnknownVariablesNotice template={values.template} game={game} />
            </StepCard>
          </div>

          <aside aria-label="Output" className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-6">
            <ChatPreview
              botName={bot.name}
              reply={reply}
              trigger={`!${commandNameOk ? commandName.data : DEFAULT_COMMAND_NAME}`}
              loading={checking}
            />
            {over ? (
              // The message counter already announces going over, so this one stays quiet.
              <Notice tone="warning" title="Over the limit" live={false}>
                {`Twitch cuts a chat line off at ${bot.limit} characters. Your command is ${commandLength} with its URLs, so shorten the message.`}
              </Notice>
            ) : null}
            <div ref={outputRef}>
              <CommandOutput command={command} botName={bot.name} keyword={bot.keyword(parsed.success ? parsed.data.commandName : undefined)} disabled={!ready} missing={missing} />
            </div>
            <ApiUrlOutput urls={apiUrls} disabled={!ready} missing={missing.replace("command", "URLs")} />
          </aside>
        </div>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-300 justify-between gap-4 p-6 max-sm:flex-col max-sm:p-4">
          <p className="type-caption text-ink-muted">No account. Nothing saved. Your command is the whole configuration.</p>
        </div>
      </footer>

      {showCopyBar ? <CopyBar command={command} /> : null}
    </div>
  )
}

const LIST = new Intl.ListFormat("en", { type: "conjunction" })

/** Room past the limit so an over-long paste shows the "too long" error instead of being silently cut. */
const COMMAND_NAME_INPUT_MAX = COMMAND_NAME_MAX + 10

/** A per-game name to suggest: "lolrank" for League of Legends, "blitzrating" for Chess.com Blitz.
 *  Chess.com reports a rating, not a rank. */
function commandNameExample(game: Game, scope: string): string {
  return game.id === "lol" ? "lolrank" : `${scope.toLowerCase()}rating`
}

/** The "Check player" outcome. Progress and results go in a polite region that is always mounted, so they're
 *  announced even though the notices mount already filled. "Not found" is an error, so it's role="alert". */
function CheckResult({ check, game, player, scope }: { check: Check | null; game: Game; player: string; scope: string }) {
  return (
    <>
      <LiveRegion>{check ? <CheckStatus check={check} game={game} player={player} scope={scope} /> : null}</LiveRegion>
      {check?.status === "not-found" ? (
        <Notice tone="danger" title="Not found">
          {game.riotId
            ? `No player called ${player} in ${scope}. Check the spelling and the tag after the #.`
            : `No Chess.com member called ${player}. Check the spelling.`}
        </Notice>
      ) : null}
    </>
  )
}

function CheckStatus({ check, game, player, scope }: { check: Check; game: Game; player: string; scope: string }) {
  switch (check.status) {
    case "loading":
      return <span className="sr-only">{`Checking ${player} in ${scope}.`}</span>
    case "found":
      return (
        <Notice tone="success" title="Player found" live={false}>
          {foundSummary(check, scope)}
        </Notice>
      )
    case "not-found":
      return null
    case "rate-limited":
      return (
        <Notice tone="warning" title="Lookup busy" live={false}>
          {`The player lookup is busy. Try again ${waitFor(check.retryAfter)}.`}
        </Notice>
      )
    case "unavailable":
      return (
        <Notice tone="warning" title="Not checked" live={false}>
          {check.upstream
            ? `We couldn't reach ${game.provider}. Try again in a minute.`
            : "We couldn't reach the player lookup. Try again in a minute."}
        </Notice>
      )
  }
}

/** "NightOwl#NA1 is Platinum II 63 LP in NA." / "NightOwl is rated 1,482 in Rapid." */
function foundSummary(found: Extract<LookupResult, { status: "found" }>, scope: string): string {
  if (found.game === "lol") {
    const { rank } = found.variables
    return rank === "Unranked" ? `${found.player} is unranked in ${scope}.` : `${found.player} is ${rank} in ${scope}.`
  }
  const { rating } = found.variables
  return rating === "Unrated" ? `${found.player} has no ${scope} rating yet.` : `${found.player} is rated ${rating} in ${scope}.`
}

/** "in 30 seconds", "in 2 minutes", or "in a minute" when the API didn't say. */
function waitFor(seconds: number | null): string {
  if (seconds === null || seconds <= 0) return "in a minute"
  if (seconds === 1) return "in a second"
  if (seconds < 60) return `in ${seconds} seconds`
  const minutes = Math.ceil(seconds / 60)
  return minutes === 1 ? "in a minute" : `in ${minutes} minutes`
}

/** The mobile Copy bar (under 640px). The same command and copy behavior as CommandOutput's button. */
function CopyBar({ command }: { command: string }) {
  const { state, copy } = useCopy(command)
  return (
    <div className="fixed inset-x-0 bottom-0 z-10 flex flex-col gap-2 border-t bg-card px-4 pt-3 pb-[calc(--spacing(3)+env(safe-area-inset-bottom))] sm:hidden">
      <Button variant="primary" size="lg" block icon={state === "copied" ? "check" : "copy"} onClick={copy}>
        {state === "copied" ? "Copied" : "Copy command"}
      </Button>
      {state === "failed" ? (
        <p className="type-caption text-ink-muted">Your browser blocked copying. Scroll down to your command and copy it yourself.</p>
      ) : null}
      <span role="status" className="sr-only">
        {state === "copied" ? "Command copied." : state === "failed" ? "Copying didn't work." : ""}
      </span>
    </div>
  )
}

/** Whether the element is on screen. `rootMargin` shrinks the viewport, e.g. to leave room for the Copy bar. */
function useInView(ref: RefObject<HTMLElement | null>, rootMargin?: string): boolean {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, rootMargin])
  return inView
}
