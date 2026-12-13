/* The lookup behind "Check player". The contract is docs/api-contract.md.
   - League of Legends: GET {VITE_API_BASE}/lookup/lol/{player}/{scope}, which returns the player's rank.
   - Chess.com: GET {VITE_API_BASE}/chesscom/{username}/exists, which only says whether the member exists:
     { "username": "hikaru", "exists": true }. A missing member is a 200 with exists: false.
   The value URLs the bot fetches are built in command.ts (valueUrl).

   With VITE_USE_MOCK_API=true, League of Legends lookups are answered in the browser by ./api.mock.ts instead,
   until that backend exists. Chess.com always calls the API.
   To drop the mock: delete that file and the VITE_USE_MOCK_API branch in defaultFetch() below. */

import { z } from "zod";

import { apiBase, encodePart, playerPath } from "./command";
import { asGame, type GameId, type GameRef } from "./games";

const value = z.string();

const lolVariables = z.object({ rank: value });

const lolLookupSchema = z.object({
  game: z.literal("lol"),
  scope: z.string(),
  player: z.string().min(1),
  variables: lolVariables,
});

const chessComExistsSchema = z.object({ username: z.string().min(1), exists: z.boolean() });

/** League of Legends numbers, as display strings: "Platinum II 63 LP". */
export type LolVariables = z.infer<typeof lolVariables>;
/** A found player. `player` is the name to show: for League of Legends the canonical Riot ID, for Chess.com the
 *  username the API checked. The Chess.com check carries no numbers. */
export type LookupResponse =
  | z.infer<typeof lolLookupSchema>
  | { game: "chesscom"; scope: string; player: string };

export type LookupResult =
  | ({ status: "found" } & LookupResponse)
  | { status: "not-found" }
  /** `retryAfter` is in seconds, or null if the API didn't say. */
  | { status: "rate-limited"; retryAfter: number | null }
  /** `upstream`: the API answered 502, 503 or 504, so Riot or Chess.com is down or slow. Otherwise the API itself couldn't be reached
   *  or answered something unexpected. */
  | { status: "unavailable"; upstream: boolean };

export interface LookupOptions {
  signal?: AbortSignal;
  /** Replaces the default fetch (the mock, or the browser's). For tests. */
  fetch?: typeof fetch;
}

/** League of Legends: {base}/lookup/lol/{player}/{scope}. Chess.com: {base}/chesscom/{username}/exists. */
export function lookupUrl(game: GameRef, scope: string, player: string): string {
  const g = asGame(game);
  if (g.id === "chesscom") return `${apiBase()}/chesscom/${encodePart(player)}/exists`;
  return `${apiBase()}/lookup/${playerPath(g, scope, player)}`;
}

const UPSTREAM_STATUSES = new Set([502, 503, 504]);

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
    const doFetch = fetchImpl ?? (await defaultFetch(g.id));
    res = await doFetch(lookupUrl(g, scope, player), { signal, headers: { Accept: "application/json" } });
    if (res.status === 404) return { status: "not-found" };
    if (res.status === 429) return { status: "rate-limited", retryAfter: parseRetryAfter(res.headers.get("Retry-After")) };
    if (UPSTREAM_STATUSES.has(res.status)) return { status: "unavailable", upstream: true };
    if (!res.ok) return unavailable;
    body = await res.json();
  } catch (err) {
    if (signal?.aborted) throw err;
    return unavailable;
  }

  if (g.id === "chesscom") {
    const parsed = chessComExistsSchema.safeParse(body);
    if (!parsed.success) return unavailable;
    if (!parsed.data.exists) return { status: "not-found" };
    return { status: "found", game: "chesscom", scope: scope.toLowerCase(), player: parsed.data.username };
  }

  const parsed = lolLookupSchema.safeParse(body);
  if (!parsed.success) return unavailable;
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

async function defaultFetch(game: GameId): Promise<typeof fetch> {
  // Vite inlines the flag at build time, so with it off the mock isn't in the production bundle.
  if (import.meta.env.VITE_USE_MOCK_API === "true" && game === "lol") return (await import("./api.mock")).mockFetch;
  return fetch;
}
