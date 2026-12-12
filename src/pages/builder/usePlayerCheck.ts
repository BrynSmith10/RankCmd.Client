import { useEffect, useRef, useState } from "react"

import { lookupPlayer, type LookupResult } from "@/lib/api"
import type { Game } from "@/lib/games"

/** A "Check player" run, tied to the game, scope and player it was for. */
export type Check = { key: string } & ({ status: "loading" } | LookupResult)

/** The "Check player" lookup. A result only applies to the game, scope and player it was run for, so `check` is
 *  null once any of them changes. A new run, `cancel()` or unmounting aborts the one in flight. */
export function usePlayerCheck(game: Game, scope: string, player: string | undefined) {
  const [state, setState] = useState<Check | null>(null)
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])

  const keyFor = (p: string) => `${game.id}|${scope}|${p}`
  const check = player !== undefined && state?.key === keyFor(player) ? state : null

  async function run(p: string) {
    const key = keyFor(p)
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
