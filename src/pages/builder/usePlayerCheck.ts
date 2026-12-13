import { useEffect, useRef, useState } from "react"

import { lookupPlayer, type LookupResult } from "@/lib/api"
import type { Game } from "@/lib/games"

/** A "Check player" run, tied to the game, scope and player it was for. */
export type Check = { key: string } & ({ status: "loading" } | LookupResult)

/** How long the player and scope must stay put before the lookup runs on its own. */
export const AUTO_CHECK_MS = 600

/** The "Check player" lookup. It runs on its own once a valid player has stopped changing for AUTO_CHECK_MS (and
 *  again when the Chess.com time control changes), so the chat preview can show their real numbers; "Check player"
 *  runs it at once. A result only applies to the game, player and (for Chess.com) time control it was run for, so
 *  `check` is null once any of them changes. A new run, `cancel()` or unmounting aborts the one in flight. */
export function usePlayerCheck(game: Game, scope: string, player: string | undefined) {
  const [state, setState] = useState<Check | null>(null)
  const abort = useRef<AbortController | null>(null)
  /** The key of the last run, so the automatic run doesn't repeat one "Check player" already started. */
  const lastKey = useRef<string | null>(null)
  useEffect(() => () => abort.current?.abort(), [])

  // A Riot ID is global, so the League of Legends check doesn't depend on the region: switching it keeps the result.
  const keyFor = (p: string) => (game.riotId ? `${game.id}|${p}` : `${game.id}|${scope}|${p}`)
  const check = player !== undefined && state?.key === keyFor(player) ? state : null

  // `run` closes over this render's game and scope, which are the deps, so it's current when the timer fires.
  useEffect(() => {
    if (player === undefined) return
    const t = setTimeout(() => {
      if (lastKey.current !== keyFor(player)) void run(player)
    }, AUTO_CHECK_MS)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run and keyFor change every render; see above.
  }, [game.id, scope, player])

  async function run(p: string) {
    const key = keyFor(p)
    lastKey.current = key
    abort.current?.abort()
    const ctrl = new AbortController()
    abort.current = ctrl
    setState({ key, status: "loading" })
    try {
      setState({ key, ...(await lookupPlayer(game, scope, p, { signal: ctrl.signal })) })
    } catch {
      // Aborted: a newer check or a game switch took over.
    }
  }

  function cancel() {
    abort.current?.abort()
    lastKey.current = null
    setState(null)
  }

  return {
    check,
    checking: check?.status === "loading",
    /** The player's name as Riot or Chess.com writes it, once found. */
    foundName: check?.status === "found" ? check.player : undefined,
    run,
    cancel,
  }
}
