import { LiveRegion, Notice } from "@/components/rc/Notice"
import type { LookupResult } from "@/lib/api"
import type { Game } from "@/lib/games"

import type { Check } from "./usePlayerCheck"

interface CheckResultProps {
  check: Check | null
  game: Game
  player: string
  scope: string
}

/** The "Check player" outcome. Progress and results go in a polite region that is always mounted, so they're
 *  announced even though the notices mount already filled. "Not found" is an error, so it's role="alert". */
export function CheckResult({ check, game, player, scope }: CheckResultProps) {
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

function CheckStatus({ check, game, player, scope }: CheckResultProps & { check: Check }) {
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
