import { useRef } from "react"
import { cn } from "cn"

import { SiteFooter } from "@/components/layout/SiteFooter"
import { SiteHeader } from "@/components/layout/SiteHeader"
import { ApiUrlOutput } from "@/components/rc/ApiUrlOutput"
import { BotOption, BotOptionGroup } from "@/components/rc/BotOption"
import { ChatPreview } from "@/components/rc/ChatPreview"
import { CommandOutput } from "@/components/rc/CommandOutput"
import { GameTile, GameTileGroup } from "@/components/rc/GameTile"
import { Notice } from "@/components/rc/Notice"
import { StepCard } from "@/components/rc/StepCard"
import { useInView } from "@/hooks/useInView"
import { BOTS } from "@/lib/bots"
import { GAMES } from "@/lib/games"

import { CommandStep } from "./CommandStep"
import { CopyBar } from "./CopyBar"
import { PlayerStep } from "./PlayerStep"
import { useBuilder } from "./useBuilder"

/** The home page: four steps on the left, the live chat preview and command on the right. */
export default function Builder() {
  const b = useBuilder()

  // Under 640px a Copy bar sticks to the bottom once the command is valid, until the real Copy button is on screen.
  const outputRef = useRef<HTMLDivElement>(null)
  const outputInView = useInView(outputRef, "0px 0px -80px 0px")
  const showCopyBar = b.ready && !outputInView

  return (
    <div className={cn("min-h-svh", showCopyBar && "max-sm:pb-20")}>
      <SiteHeader />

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
            <StepCard step={1} kicker="Game" title="Pick your game" status={b.stepStatus(0)}>
              <GameTileGroup value={b.game.id} onValueChange={b.pickGame} aria-label="Game">
                {GAMES.map((g) => (
                  <GameTile key={g.id} game={g} />
                ))}
              </GameTileGroup>
            </StepCard>

            <PlayerStep
              form={b.form}
              game={b.game}
              scope={b.values.scope}
              queue={b.values.queue}
              status={b.stepStatus(1)}
              player={b.player}
              playerOk={b.playerOk}
              check={b.check}
              checking={b.checking}
              onCheck={b.runCheck}
            />

            <StepCard
              step={3}
              kicker="Chatbot"
              title="Choose your chatbot"
              description="Pick the bot that already runs in your chat."
              status={b.stepStatus(2)}
            >
              <BotOptionGroup value={b.bot.id} onValueChange={(id) => b.form.setValue("bot", id)} aria-label="Chatbot">
                {BOTS.map((bot) => (
                  <BotOption key={bot.id} bot={bot} />
                ))}
              </BotOptionGroup>
            </StepCard>

            <CommandStep
              form={b.form}
              game={b.game}
              bot={b.bot}
              scope={b.values.scope}
              template={b.values.template}
              status={b.stepStatus(3)}
              commandLength={b.commandLength}
            />
          </div>

          <aside aria-label="Output" className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-6">
            <ChatPreview
              botName={b.bot.name}
              reply={b.reply}
              live={b.replyIsLive}
              trigger={b.chatTrigger}
              loading={b.checking}
            />
            {b.over ? (
              // The message counter already announces going over, so this one stays quiet.
              <Notice tone="warning" title="Over the limit" live={false}>
                {`Twitch cuts a chat line off at ${b.bot.limit} characters. Your command is ${b.commandLength} with its URLs, so shorten the message.`}
              </Notice>
            ) : null}
            <div ref={outputRef}>
              <CommandOutput
                command={b.command}
                botName={b.bot.name}
                keyword={b.keyword}
                disabled={!b.ready}
                missing={b.missing}
              />
            </div>
            <ApiUrlOutput urls={b.apiUrls} disabled={!b.ready} missing={b.missing.replace("command", "URLs")} />
          </aside>
        </div>
      </main>

      <SiteFooter />

      {showCopyBar ? <CopyBar command={b.command} /> : null}
    </div>
  )
}
