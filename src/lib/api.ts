/* "Check player": asks the same endpoint the bot will fetch, with a short message of its own.
   Assumes the API answers in plain text (it's what the bot posts) and 404s for a player it can't find. */

import { buildUrl } from "./command";
import type { Game, GameId } from "./games";

/** What the lookup asks the API to say back. */
const CHECK_TEMPLATE: Record<GameId, string> = {
  lol: "{player} is {rank} ({lp}) in {region}.",
  chesscom: "{player} is rated {rating} in {mode}.",
};

export type CheckResult =
  | { status: "found"; reply: string }
  | { status: "missing" }
  | { status: "unavailable" };

export async function checkPlayer(game: Game, scope: string, player: string, signal?: AbortSignal): Promise<CheckResult> {
  try {
    const res = await fetch(buildUrl(game, scope, player, CHECK_TEMPLATE[game.id]), { signal });
    if (res.status === 404) return { status: "missing" };
    if (!res.ok) return { status: "unavailable" };
    return { status: "found", reply: (await res.text()).trim() };
  } catch (err) {
    if (signal?.aborted) throw err;
    return { status: "unavailable" };
  }
}
