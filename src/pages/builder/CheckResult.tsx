import { LiveRegion, Notice } from "@/components/rc/Notice"
import type { LookupResult } from "@/lib/api"
import type { Game } from "@/lib/games"

import type { Check } from "./usePlayerCheck"

interface CheckResultProps {
  check: Check | null
  game: Game
  player: string
  scope: string
  /** The League of Legends queue's label, "Solo/Duo" or "Flex". "" for Chess.com. */
  queue: string
}

/** The "Check player" outcome. Progress and results go in a polite region that is always mounted, so they're
 *  announced even though the notices mount already filled. "Not found" is an error, so it's role="alert". */
export function CheckResult({ check, game, player, scope, queue }: CheckResultProps) {
  return (
    <>
      <LiveRegion>
        {check ? <CheckStatus check={check} game={game} player={player} scope={scope} queue={queue} /> : null}
      </LiveRegion>
      {check?.status === "not-found" ? (
        <Notice tone="danger" title="Not found">
          {game.riotId
            ? `No Riot ID called ${player}. Check the spelling and the tag after the #.`
            : `No Chess.com member called ${player}. Check the spelling.`}
        </Notice>
      ) : null}
    </>
  )
}

function CheckStatus({ check, game, player, scope, queue }: CheckResultProps & { check: Check }) {
  switch (check.status) {
    case "loading":
      return (
        <span className="sr-only">
          {game.riotId ? `Checking ${player} in ${queue} on ${scope}.` : `Checking ${player} in ${scope}.`}
        </span>
      )
    case "found":
      if (check.game === "chesscom") return <ChessComFound found={check} scope={scope} />
      return <LolFound found={check} scope={scope} queue={queue} />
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

type Found = Extract<LookupResult, { status: "found" }>

/** "NightOwl#NA1 is Gold II 45 LP in Solo/Duo on NA." A Riot ID is global but a rank is per region and queue, so no
 *  rank usually means the wrong region or a queue they don't play: an empty state that says so, not an error. */
function LolFound({ found, scope, queue }: { found: Extract<Found, { game: "lol" }>; scope: string; queue: string }) {
  const { player, rank } = found
  if (rank === null) {
    return (
      <Notice tone="info" title="Unranked" live={false}>
        {`${player} has no ${queue} rank on ${scope} this season. Pick the region and queue they play.`}
      </Notice>
    )
  }
  return (
    <Notice tone="success" title="Player found" live={false}>
      {`${player} is ${rank} in ${queue} on ${scope}.`}
    </Notice>
  )
}

/** "nightowl is rated 1482 in Blitz. Peak 1560." with a link to the peak game when Chess.com gives one.
 *  No rating in the time control is normal (plenty of members never play Daily), so it's an empty state, not an error. */
function ChessComFound({ found, scope }: { found: Extract<Found, { game: "chesscom" }>; scope: string }) {
  const { player, rating, peak } = found
  if (rating === null && peak === null) {
    return (
      <Notice tone="info" title="Not rated" live={false}>
        {`${player} is on Chess.com but has no ${scope} rating yet. Pick a time control they play.`}
      </Notice>
    )
  }

  const now =
    rating === null ? `${player} has no current ${scope} rating.` : `${player} is rated ${rating} in ${scope}.`
  return (
    <Notice tone="success" title="Player found" live={false}>
      {now}
      {peak ? ` Peak ${peak.rating}.` : null}
      {peak?.gameUrl ? (
        <>
          {" "}
          <a
            href={peak.gameUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-volt-ink underline underline-offset-4"
          >
            View peak game<span className="sr-only"> on Chess.com, opens in a new tab</span>
          </a>
        </>
      ) : null}
    </Notice>
  )
}

/** "in 30 seconds", "in 2 minutes", or "in a minute" when the API didn't say. */
function waitFor(seconds: number | null): string {
  if (seconds === null || seconds <= 0) return "in a minute"
  if (seconds === 1) return "in a second"
  if (seconds < 60) return `in ${seconds} seconds`
  const minutes = Math.ceil(seconds / 60)
  return minutes === 1 ? "in a minute" : `in ${minutes} minutes`
}
