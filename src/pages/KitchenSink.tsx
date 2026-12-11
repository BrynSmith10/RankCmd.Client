// TEMPORARY: every state of the ported rc components, for checking against design/screenshots/.
// Each section is a 960px frame laid out like its screenshot (which are 1920px wide at 2x).
// `/kitchen-sink?only=button` renders one frame alone at the top-left, for screenshot diffs.
// Delete this file and its route in App.tsx once the builder page is in.
import { useState, type ReactNode } from "react"

import { BotOption, BotOptionGroup } from "@/components/rc/BotOption"
import { Button } from "@/components/rc/Button"
import { ChatPreview } from "@/components/rc/ChatPreview"
import { CommandOutput } from "@/components/rc/CommandOutput"
import { GameTile, GameTileGroup } from "@/components/rc/GameTile"
import { Notice } from "@/components/rc/Notice"
import { SegmentedControl } from "@/components/rc/SegmentedControl"
import { StepCard } from "@/components/rc/StepCard"
import { TemplateEditor, UnknownVariablesNotice } from "@/components/rc/TemplateEditor"
import { TextField } from "@/components/rc/TextField"
import { VariableChip } from "@/components/rc/VariableChip"
import { Wordmark } from "@/components/rc/Wordmark"
import { BOTS, FOSSABOT, NIGHTBOT, STREAMELEMENTS, findBot, type BotId } from "@/lib/bots"
import { buildCommand, carryTemplate, renderTemplate } from "@/lib/command"
import { CHESS_COM, GAMES, LEAGUE_OF_LEGENDS, findGame, type GameId } from "@/lib/games"

function Frame({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  const only = new URLSearchParams(window.location.search).get("only")
  if (only && only !== id) return null
  return (
    <section aria-labelledby={`${id}-title`} className="flex flex-col gap-2">
      <div className={only ? "sr-only" : "flex items-baseline gap-3 px-6"}>
        <h2 id={`${id}-title`} className="type-overline text-ink-muted">
          {`// ${title}`}
        </h2>
        {note ? <p className="type-caption text-ink-faint">{note}</p> : null}
      </div>
      <div className="w-240 bg-background p-6">{children}</div>
    </section>
  )
}

export default function KitchenSink() {
  const only = new URLSearchParams(window.location.search).get("only")
  const [riotId, setRiotId] = useState("nightowl#NA1")
  const [riotIdBad, setRiotIdBad] = useState("nightowl")
  const [chessName, setChessName] = useState("")
  const [region, setRegion] = useState("NA")
  const [mode, setMode] = useState("Rapid")
  const [compact, setCompact] = useState("Blitz")
  const [stepPlayer, setStepPlayer] = useState("")
  const [tileGame, setTileGame] = useState<GameId>("lol")
  const [botId, setBotId] = useState<BotId>("nightbot")
  const [chips, setChips] = useState<string[]>([])
  const [tpl, setTpl] = useState(LEAGUE_OF_LEGENDS.presets[0].template)

  // Live wiring: game tiles + bot rows + editor, the way the builder will use them.
  const [liveGameId, setLiveGameId] = useState<GameId>("lol")
  const [liveBotId, setLiveBotId] = useState<BotId>("nightbot")
  const [liveTpl, setLiveTpl] = useState(LEAGUE_OF_LEGENDS.presets[0].template)
  const liveGame = findGame(liveGameId)
  const liveBot = findBot(liveBotId)
  const liveReply = renderTemplate(liveTpl, liveGame)
  const liveCommand = buildCommand({ game: liveGame, bot: liveBot, template: liveTpl })
  const [liveLoading, setLiveLoading] = useState(false)
  const [copies, setCopies] = useState(0)
  function pickLiveGame(id: GameId) {
    setLiveTpl(carryTemplate(liveTpl, liveGame, id))
    setLiveGameId(id)
  }

  return (
    <main className={only ? "bg-background" : "flex min-h-svh flex-col gap-10 bg-background py-10"}>
      {only ? null : (
        <header className="flex flex-col gap-1 px-6">
          <p className="type-overline text-ink-muted">Temporary // Kitchen sink</p>
          <h1 className="type-heading-1 text-foreground">Component states</h1>
          <p className="text-ink-muted">Hover, focus and arrow keys are live: use the mouse and Tab to check them.</p>
        </header>
      )}

      <Frame id="wordmark" title="Wordmark" note="lg, md, compact">
        <div className="flex flex-wrap items-center gap-8">
          <Wordmark size="lg" />
          <Wordmark />
          <Wordmark compact />
        </div>
      </Frame>

      <Frame id="button" title="Button" note="Row 1-2 match button.png; the rest cover every variant and size">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" size="lg" icon="copy">
              Copy command
            </Button>
            <Button>Check player</Button>
            <Button variant="ghost" icon="reset">
              Reset message
            </Button>
            <Button variant="danger">Clear all</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" disabled>
              Copy command
            </Button>
            <Button loading>Checking</Button>
            <Button variant="ghost" size="sm" icon="spark">
              Hype
            </Button>
            <Button size="sm" icon="plus">
              Add game
            </Button>
          </div>
          {only ? null : (
            <>
              {(["primary", "secondary", "ghost", "danger"] as const).map((variant) => (
                <div key={variant} className="flex flex-wrap items-center gap-3">
                  <span className="type-code-sm w-20 text-ink-faint">{variant}</span>
                  {(["sm", "md", "lg"] as const).map((size) => (
                    <Button key={size} variant={variant} size={size} icon="search">
                      {`Check ${size}`}
                    </Button>
                  ))}
                  <Button variant={variant} disabled>
                    Disabled
                  </Button>
                  <Button variant={variant} loading>
                    Checking
                  </Button>
                </div>
              ))}
              <div className="flex w-87.5 flex-col gap-2">
                <Button variant="primary" size="lg" icon="check" block>
                  Copied
                </Button>
                <p className="type-caption text-ink-muted">Block, full width.</p>
              </div>
            </>
          )}
        </div>
      </Frame>

      <Frame id="text-field" title="Text field" note="Row 1 matches text-field.png">
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-start gap-5">
            <TextField
              className="w-87.5"
              label={LEAGUE_OF_LEGENDS.idLabel}
              value={riotId}
              onChange={setRiotId}
              placeholder={LEAGUE_OF_LEGENDS.placeholder}
              hint={LEAGUE_OF_LEGENDS.idHint}
            />
            <TextField
              className="w-87.5"
              label={LEAGUE_OF_LEGENDS.idLabel}
              value={riotIdBad}
              onChange={setRiotIdBad}
              placeholder={LEAGUE_OF_LEGENDS.placeholder}
              error="Add your tag after the #, like nightowl#NA1."
            />
          </div>
          {only ? null : (
            <div className="flex flex-wrap items-start gap-5">
              <TextField
                className="w-87.5"
                label={CHESS_COM.idLabel}
                value={chessName}
                onChange={(v) => setChessName(v.replace(/^@/, ""))}
                placeholder={CHESS_COM.placeholder}
                hint="Empty, mono, showing the placeholder."
                mono
              />
              <TextField className="w-87.5" label="No hint" value="nightowl" onChange={() => {}} mono />
              <TextField className="w-87.5" label="Disabled" value="nightowl#NA1" onChange={() => {}} disabled />
            </div>
          )}
        </div>
      </Frame>

      <Frame id="segmented-control" title="Segmented control" note="Region and Time control match segmented-control.png">
        <div className="flex flex-col gap-4">
          <SegmentedControl label={LEAGUE_OF_LEGENDS.scopeLabel} options={[...LEAGUE_OF_LEGENDS.scopes]} value={region} onChange={setRegion} />
          <SegmentedControl label={CHESS_COM.scopeLabel} options={[...CHESS_COM.scopes]} value={mode} onChange={setMode} />
          {only ? null : (
            <SegmentedControl
              aria-label="Time control, no visible label, object options, middle selected"
              options={CHESS_COM.scopes.map((s) => ({ value: s.toLowerCase(), label: s }))}
              value={compact.toLowerCase()}
              onChange={(v) => setCompact(v[0].toUpperCase() + v.slice(1))}
            />
          )}
        </div>
      </Frame>

      <Frame id="notice" title="Notice" note="Matches notice.png">
        <div className="flex w-140 flex-col gap-3">
          <Notice tone="success" title="Player found">
            nightowl#NA1 is Platinum II in NA.
          </Notice>
          <Notice tone="warning" title="Over the limit">
            Nightbot posts up to 400 characters. Your message is 432, so the end will be cut off.
          </Notice>
          <Notice tone="danger" title="Not found">
            No player called nightowl#NA2 in NA. Check the tag after the #.
          </Notice>
          <Notice tone="info" title="Heads up">
            Chess.com can take a while to update ratings, so a game you just finished may not show yet.
          </Notice>
          {only ? null : <Notice title="Title only" />}
        </div>
      </Frame>

      <Frame id="step-card" title="Step card" note="Done and active match step-card.png; idle and no-kicker follow">
        <div className="flex w-170 flex-col gap-4">
          <StepCard step={1} kicker="Game" title="Pick your game" status="done">
            <p className="type-caption text-ink-muted">League of Legends</p>
          </StepCard>
          <StepCard
            step={2}
            kicker="Player"
            title="Enter your player"
            description="We look up this account every time someone types the command."
            status="active"
          >
            <TextField label={LEAGUE_OF_LEGENDS.idLabel} value={stepPlayer} onChange={setStepPlayer} placeholder={LEAGUE_OF_LEGENDS.placeholder} />
          </StepCard>
          {only ? null : (
            <>
              <StepCard step={3} kicker="Chatbot" title="Choose your chatbot" description="Pick the bot that already runs in your chat.">
                <p className="type-caption text-ink-muted">Idle: faint numeral, line-strong brackets, no tag.</p>
              </StepCard>
              <StepCard step={4} title="Write the message">
                <p className="type-caption text-ink-muted">No kicker: the overline falls back to the step number.</p>
              </StepCard>
            </>
          )}
        </div>
      </Frame>

      <Frame id="game-tile" title="Game tile" note="Matches game-tile.png. Arrow keys move and select">
        <GameTileGroup aria-label="Game" value={tileGame} onValueChange={setTileGame} className="w-180">
          {GAMES.map((g) => (
            <GameTile key={g.id} game={g} />
          ))}
        </GameTileGroup>
      </Frame>

      <Frame id="bot-option" title="Bot option" note="Matches bot-option.png. Arrow keys move and select">
        <BotOptionGroup aria-label="Chatbot" value={botId} onValueChange={setBotId} className="w-140">
          {BOTS.map((b) => (
            <BotOption key={b.id} bot={b} />
          ))}
        </BotOptionGroup>
      </Frame>

      <Frame id="variable-chip" title="Variable chip" note="League of Legends chips, then a static chip. Matches variable-chip.png">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {LEAGUE_OF_LEGENDS.variables.map((v) => (
              <VariableChip key={v} name={v} onInsert={(t) => setChips((c) => [...c, t])} />
            ))}
            <VariableChip name="rank" />
          </div>
          {only ? null : (
            <>
              <div className="flex flex-wrap items-center gap-3">
                {CHESS_COM.variables.map((v) => (
                  <VariableChip key={v} name={v} onInsert={(t) => setChips((c) => [...c, t])} />
                ))}
              </div>
              <p className="type-code-sm text-ink-muted">{chips.length ? `Inserted: ${chips.join(" ")}` : "Click a chip: it reports its token here."}</p>
            </>
          )}
        </div>
      </Frame>

      <Frame id="template-editor" title="Template editor" note="Matches template-editor.png: Nightbot, rendered length 35">
        <div className="flex w-160 flex-col gap-10">
          <TemplateEditor
            value={tpl}
            onChange={setTpl}
            limit={400}
            renderedLength={renderTemplate(tpl, LEAGUE_OF_LEGENDS).length}
            variables={LEAGUE_OF_LEGENDS.variables}
            presets={LEAGUE_OF_LEGENDS.presets}
            onReset={() => setTpl(LEAGUE_OF_LEGENDS.presets[0].template)}
          />
          {only ? null : (
            <>
              <TemplateEditor
                label="Near the limit"
                value={CHESS_COM.presets[2].template}
                onChange={() => {}}
                limit={400}
                renderedLength={372}
                variables={CHESS_COM.variables}
                presets={CHESS_COM.presets}
              />
              <TemplateEditor
                label="Over the limit"
                value={CHESS_COM.presets[2].template}
                onChange={() => {}}
                limit={400}
                renderedLength={432}
                variables={CHESS_COM.variables}
                presets={CHESS_COM.presets}
              />
            </>
          )}
        </div>
      </Frame>

      <Frame id="chat-preview" title="Chat preview" note="Matches chat-preview.png: Nightbot, the Humble preset">
        <div className="flex flex-col gap-6">
          <div className="w-115">
            <ChatPreview botName={NIGHTBOT.name} reply={renderTemplate(LEAGUE_OF_LEGENDS.presets[2].template, LEAGUE_OF_LEGENDS)} />
          </div>
          {only ? null : (
            <div className="grid grid-cols-2 items-start gap-6">
              <ChatPreview botName={STREAMELEMENTS.name} reply="" loading />
              <ChatPreview
                botName={FOSSABOT.name}
                viewer="a_very_long_viewer_name_2009"
                trigger="!elo"
                reply={renderTemplate(CHESS_COM.presets[1].template, CHESS_COM, "Blitz")}
              />
            </div>
          )}
        </div>
      </Frame>

      <Frame id="command-output" title="Command output" note="Ready and disabled match command-output.png">
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-2 items-start gap-6">
            <CommandOutput
              botName={NIGHTBOT.name}
              command={buildCommand({ game: LEAGUE_OF_LEGENDS, bot: NIGHTBOT, scope: "NA", player: "nightowl#NA1", template: LEAGUE_OF_LEGENDS.presets[0].template })}
            />
            <CommandOutput botName={NIGHTBOT.name} command="" disabled missing="Add your Riot ID to get your command." />
          </div>
          {only ? null : (
            <div className="grid grid-cols-2 items-start gap-6">
              <CommandOutput
                botName={STREAMELEMENTS.name}
                command={buildCommand({ game: CHESS_COM, bot: STREAMELEMENTS, scope: "Blitz", player: "hikaru", template: CHESS_COM.presets[2].template.repeat(4) })}
              />
              <CommandOutput command="" disabled />
            </div>
          )}
        </div>
      </Frame>

      {only ? null : (
        <Frame
          id="wiring"
          title="Wiring"
          note="Switch games: a preset carries over, a custom message stays and gets a warning. Type to see the reply fade in; clear the message to disable Copy"
        >
          <div className="flex w-170 flex-col gap-6">
            <StepCard step={1} kicker="Game" title="Pick your game" status="done">
              <GameTileGroup aria-label="Game" value={liveGameId} onValueChange={pickLiveGame}>
                {GAMES.map((g) => (
                  <GameTile key={g.id} game={g} />
                ))}
              </GameTileGroup>
            </StepCard>
            <StepCard step={3} kicker="Chatbot" title="Choose your chatbot" status="done">
              <BotOptionGroup aria-label="Chatbot" value={liveBotId} onValueChange={setLiveBotId}>
                {BOTS.map((b) => (
                  <BotOption key={b.id} bot={b} />
                ))}
              </BotOptionGroup>
            </StepCard>
            <StepCard step={4} kicker="Message" title="Write the message" status="active">
              <TemplateEditor
                value={liveTpl}
                onChange={setLiveTpl}
                limit={liveBot.limit}
                renderedLength={liveReply.length}
                variables={liveGame.variables}
                presets={liveGame.presets}
                onReset={() => setLiveTpl(liveGame.presets[0].template)}
              />
              <UnknownVariablesNotice template={liveTpl} game={liveGame} />
            </StepCard>
            <div className="flex flex-col gap-4">
              <ChatPreview botName={liveBot.name} reply={liveReply} loading={liveLoading} />
              <CommandOutput
                botName={liveBot.name}
                command={liveCommand}
                disabled={!liveTpl.trim()}
                missing="Write a message to get your command."
                onCopy={() => setCopies((n) => n + 1)}
              />
              <div className="flex items-center gap-3">
                <Button size="sm" onClick={() => setLiveLoading((l) => !l)}>
                  {liveLoading ? "Show the reply" : "Show loading"}
                </Button>
                <p className="type-code-sm text-ink-muted">{`onCopy calls: ${copies}`}</p>
              </div>
            </div>
          </div>
        </Frame>
      )}
    </main>
  )
}
