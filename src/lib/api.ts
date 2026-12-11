/* The lookup behind "Check player": GET {VITE_API_BASE}/lookup/{game}/{scope}/{player}.
   The contract is docs/api-contract.md. The message endpoint the bot fetches is built in command.ts (buildUrl).

   With VITE_USE_MOCK_API=true, requests are answered in the browser by ./api.mock.ts instead.
   To drop the mock: delete that file and the VITE_USE_MOCK_API branch in defaultFetch() below. */

import { z } from "zod";

import { apiBase, playerPath } from "./command";
import { asGame, type GameRef } from "./games";

const value = z.string();

const lolVariables = z.object({ rank: value, lp: value, wins: value, losses: value, winrate: value });
const chessComVariables = z.object({
  rating: value,
  peak: value,
  wins: value,
  losses: value,
  draws: value,
  winrate: value,
});

const lookupSchema = z.discriminatedUnion("game", [
  z.object({ game: z.literal("lol"), scope: z.string(), player: z.string().min(1), variables: lolVariables }),
  z.object({ game: z.literal("chesscom"), scope: z.string(), player: z.string().min(1), variables: chessComVariables }),
]);

/** League of Legends numbers, as display strings: "Platinum II", "63 LP", "54%". */
export type LolVariables = z.infer<typeof lolVariables>;
/** Chess.com numbers, as display strings: "1,482", "52%". */
export type ChessComVariables = z.infer<typeof chessComVariables>;
/** A 200 from the lookup. `player` is the canonical name, as Riot or Chess.com writes it. */
export type LookupResponse = z.infer<typeof lookupSchema>;

export type LookupResult =
  | ({ status: "found" } & LookupResponse)
  | { status: "not-found" }
  /** `retryAfter` is in seconds, or null if the API didn't say. */
  | { status: "rate-limited"; retryAfter: number | null }
  /** `upstream`: the API answered 503, so Riot or Chess.com is down. Otherwise the API itself couldn't be reached
   *  or answered something unexpected. */
  | { status: "unavailable"; upstream: boolean };

export interface LookupOptions {
  signal?: AbortSignal;
  /** Replaces the default fetch (the mock, or the browser's). For tests. */
  fetch?: typeof fetch;
}

/** {base}/lookup/{game}/{scope}/{player} */
export function lookupUrl(game: GameRef, scope: string, player: string): string {
  return `${apiBase()}/lookup/${playerPath(game, scope, player)}`;
}

/** Looks the player up. Resolves with what happened; rejects only when `signal` aborts. */
export async function lookupPlayer(
  game: GameRef,
  scope: string,
  player: string,
  { signal, fetch: fetchImpl }: LookupOptions = {},
): Promise<LookupResult> {
  const g = asGame(game);
  const unavailable = { status: "unavailable", upstream: false } as const;

  let res: Response;
  let body: unknown;
  try {
    const doFetch = fetchImpl ?? (await defaultFetch());
    res = await doFetch(lookupUrl(g, scope, player), { signal, headers: { Accept: "application/json" } });
    if (res.status === 404) return { status: "not-found" };
    if (res.status === 429) return { status: "rate-limited", retryAfter: parseRetryAfter(res.headers.get("Retry-After")) };
    if (res.status === 503) return { status: "unavailable", upstream: true };
    if (!res.ok) return unavailable;
    body = await res.json();
  } catch (err) {
    if (signal?.aborted) throw err;
    return unavailable;
  }

  const parsed = lookupSchema.safeParse(body);
  if (!parsed.success || parsed.data.game !== g.id) return unavailable;
  return { status: "found", ...parsed.data };
}

/** Retry-After as seconds: either a number of seconds or an HTTP date. Null if missing or unreadable. */
export function parseRetryAfter(header: string | null, now = Date.now()): number | null {
  const v = header?.trim();
  if (!v) return null;
  if (/^\d+$/.test(v)) return Number(v);
  // An HTTP date names the day ("Thu, 10 Dec 2026 …"); without the check, Date.parse reads "-5" as a year.
  const at = /[a-z]/i.test(v) ? Date.parse(v) : NaN;
  return Number.isNaN(at) ? null : Math.max(0, Math.ceil((at - now) / 1000));
}

async function defaultFetch(): Promise<typeof fetch> {
  // Vite inlines the flag at build time, so with it off the mock isn't in the production bundle.
  if (import.meta.env.VITE_USE_MOCK_API === "true") return (await import("./api.mock")).mockFetch;
  return fetch;
}
