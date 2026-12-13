/* The lookup behind "Check player". The contract is docs/api-contract.md. Both games ask the same URLs the bot
   fetches (valueUrl in command.ts), with Accept: application/json, and tell "no such player" from "no number yet" by
   the 404's problem title.
   - League of Legends: GET {VITE_API_BASE}/lol/{region}/{gameName}/{tagLine}/{queue} for the rank ("Gold II 45 LP"),
     a 404 "Player not found." (no such Riot ID) or "Unranked." (no rank in that queue on that region). Alongside it,
     GET {VITE_API_BASE}/riot/{gameName}/{tagLine}/exists, only for Riot's own spelling of the Riot ID:
     { "gameName", "tagLine", "exists" }. If that one fails, the Riot ID is shown as typed.
   - Chess.com: GET {VITE_API_BASE}/chesscom/{username}/{scope} for the current rating and the same with ?peak=true
     for the best, both at once. Each answers the bare rating (1102), or { "username", "rating", "date", "game"? }
     as in the contract, or a 404 "Player not found." or "No rating." (the member hasn't played that time control).
   Every request gives up after LOOKUP_TIMEOUT_MS: the API waits up to 100 seconds for Riot or Chess.com, too long
   to leave "Checking" on screen. */

import { z } from "zod";

import { apiBase, encodePart, playerPath, splitRiotId } from "./command";
import { asGame, type GameId, type GameRef } from "./games";

/** How long one lookup request may take before the builder says it couldn't reach the lookup. */
export const LOOKUP_TIMEOUT_MS = 10_000;

/** The Riot ID check's answer. `gameName` and `tagLine` are Riot's spelling when the account exists. */
const riotAccountSchema = z.object({
  gameName: z.string().min(1),
  tagLine: z.string().min(1),
  exists: z.boolean(),
});

/** The League of Legends rank, already a display string: "Gold II 45 LP". */
const lolRankSchema = z.string().trim().min(1);

/** The live API answers with the bare rating (`1102`); the contract's object form is accepted too. */
const chessComRatingSchema = z.union([
  z
    .number()
    .int()
    .transform((rating) => ({ rating, username: undefined, game: undefined })),
  z.object({
    username: z.string().min(1),
    rating: z.number().int(),
    game: z.string().optional(),
  }),
]);

/** The 404 title the API sends when the player exists but has no number there yet. Any other 404 is "not found". */
const NO_VALUE_TITLE: Record<GameId, string> = { lol: "Unranked.", chesscom: "No rating." };
const problemSchema = z.object({ title: z.string() });

/** A Chess.com member's numbers in one time control. Either can be null: "not rated" is normal, since many
 *  members never play some time controls. */
export interface ChessComRatings {
  /** Current rating, or null if they have none in this time control. */
  rating: number | null;
  /** Best rating, or null if they have none. `gameUrl` is the Chess.com game where they reached it, if known. */
  peak: { rating: number; gameUrl: string | null } | null;
}

/** A found player. `player` is the name to show: for League of Legends the Riot ID as Riot writes it
 *  ("NightOwl#NA1") when the account check answered, for Chess.com the username the API checked. */
export type LookupResponse =
  /** `rank` is null when they're unranked in that queue on that region: normal, not an error. */
  | { game: "lol"; scope: string; player: string; rank: string | null }
  | ({ game: "chesscom"; scope: string; player: string } & ChessComRatings);

export type LookupResult =
  | ({ status: "found" } & LookupResponse)
  | { status: "not-found" }
  /** `retryAfter` is in seconds, or null if the API didn't say. */
  | { status: "rate-limited"; retryAfter: number | null }
  /** `upstream`: the API answered 502, 503 or 504, so Riot or Chess.com is down or slow. Otherwise the API itself
   *  couldn't be reached in time or answered something unexpected. */
  | { status: "unavailable"; upstream: boolean };

type Failure = Extract<LookupResult, { status: "rate-limited" | "unavailable" }>;

export interface LookupOptions {
  /** League of Legends: the ranked queue's id, "solo" or "flex". Defaults to the first. */
  queue?: string;
  signal?: AbortSignal;
  /** Replaces the browser's fetch. For tests. */
  fetch?: typeof fetch;
  /** Replaces LOOKUP_TIMEOUT_MS. For tests. */
  timeoutMs?: number;
}

/** The value URL the check asks, the same one the bot fetches: {base}/lol/{region}/{gameName}/{tagLine}/{queue}, or
 *  {base}/chesscom/{username}/{scope}, plus ?peak=true for the best rating. */
export function lookupUrl(
  game: GameRef,
  scope: string,
  player: string,
  { peak = false, queue }: { peak?: boolean; queue?: string } = {},
): string {
  return `${apiBase()}/${playerPath(game, scope, player, queue)}${peak ? "?peak=true" : ""}`;
}

/** {base}/riot/{gameName}/{tagLine}/exists: Riot's spelling of a Riot ID. No region: Riot IDs are global. */
export function riotAccountUrl(riotId: string): string {
  const { gameName, tagLine } = splitRiotId(riotId);
  return `${apiBase()}/riot/${encodePart(gameName)}/${encodePart(tagLine)}/exists`;
}

const UPSTREAM_STATUSES = new Set([502, 503, 504]);
const UNAVAILABLE = { status: "unavailable", upstream: false } as const;

/** Looks the player up. Resolves with what happened; rejects only when `signal` aborts. */
export async function lookupPlayer(
  game: GameRef,
  scope: string,
  player: string,
  { queue, signal, fetch: fetchImpl, timeoutMs = LOOKUP_TIMEOUT_MS }: LookupOptions = {},
): Promise<LookupResult> {
  const g = asGame(game);
  const timeout = AbortSignal.timeout(timeoutMs);
  const send = async (url: string): Promise<Reply> => {
    try {
      return await request(fetchImpl ?? fetch, url, signal ? AbortSignal.any([signal, timeout]) : timeout);
    } catch (err) {
      // The caller aborting means a newer check took over. A timeout or a network error is an answer.
      if (signal?.aborted) throw err;
      return { ok: false, failure: UNAVAILABLE };
    }
  };

  if (g.id === "chesscom") {
    const [current, best] = await Promise.all([
      send(lookupUrl(g, scope, player)),
      send(lookupUrl(g, scope, player, { peak: true })),
    ]);
    return chessComResult(current, best, scope, player);
  }

  const [rank, account] = await Promise.all([send(lookupUrl(g, scope, player, { queue })), send(riotAccountUrl(player))]);
  return lolResult(rank, account, scope, player);
}

/** A 200 or 404 with its JSON body (undefined if it wasn't JSON), or the failure any other status means. */
type Reply = { ok: true; status: 200 | 404; body: unknown } | { ok: false; failure: Failure };

async function request(doFetch: typeof fetch, url: string, signal: AbortSignal): Promise<Reply> {
  const res = await doFetch(url, { signal, headers: { Accept: "application/json" } });
  if (res.status === 429) {
    return { ok: false, failure: { status: "rate-limited", retryAfter: parseRetryAfter(res.headers.get("Retry-After")) } };
  }
  if (UPSTREAM_STATUSES.has(res.status)) return { ok: false, failure: { status: "unavailable", upstream: true } };
  if (res.status !== 200 && res.status !== 404) return { ok: false, failure: UNAVAILABLE };
  return { ok: true, status: res.status, body: await res.json().catch(() => undefined) };
}

/** A 404's meaning: the player exists but has no value there yet (its title is the game's NO_VALUE_TITLE), or there's
 *  no such player. */
function readNotFound(game: GameId, reply: Extract<Reply, { ok: true }>): "no-value" | "not-found" {
  const problem = problemSchema.safeParse(reply.body);
  return problem.success && problem.data.title === NO_VALUE_TITLE[game] ? "no-value" : "not-found";
}

/** The rank decides the result. The account check only supplies Riot's spelling of the Riot ID, so if it fails,
 *  says the account doesn't exist or answers something odd, the Riot ID is shown as typed. */
function lolResult(rank: Reply, account: Reply, scope: string, player: string): LookupResult {
  if (!rank.ok) return rank.failure;

  let value: string | null = null;
  if (rank.status === 404) {
    if (readNotFound("lol", rank) === "not-found") return { status: "not-found" };
  } else {
    const parsed = lolRankSchema.safeParse(rank.body);
    if (!parsed.success) return UNAVAILABLE;
    value = parsed.data;
  }

  const spelled = account.ok && account.status === 200 ? riotAccountSchema.safeParse(account.body) : null;
  const name = spelled?.success && spelled.data.exists ? `${spelled.data.gameName}#${spelled.data.tagLine}` : player;
  return { status: "found", game: "lol", scope: scope.toLowerCase(), player: name, rank: value };
}

/** Combines the current and peak answers. The member is found if either one is rated or says "No rating."; a
 *  404 without that title means there's no such member. */
function chessComResult(current: Reply, best: Reply, scope: string, player: string): LookupResult {
  if (!current.ok) return current.failure;
  if (!best.ok) return best.failure;
  const now = readChessCom(current);
  const peak = readChessCom(best);
  if (now === "bad" || peak === "bad") return UNAVAILABLE;
  if (now === "not-found" && peak === "not-found") return { status: "not-found" };

  const rated = (r: typeof now) => (typeof r === "object" ? r : null);
  const nowRated = rated(now);
  const peakRated = rated(peak);
  return {
    status: "found",
    game: "chesscom",
    scope: scope.toLowerCase(),
    player: nowRated?.username ?? peakRated?.username ?? player,
    rating: nowRated?.rating ?? null,
    peak: peakRated ? { rating: peakRated.rating, gameUrl: chessComGameUrl(peakRated.game) } : null,
  };
}

function readChessCom(reply: Extract<Reply, { ok: true }>) {
  if (reply.status === 404) return readNotFound("chesscom", reply);
  const parsed = chessComRatingSchema.safeParse(reply.body);
  return parsed.success ? parsed.data : "bad";
}

/** The live values a found player gives the chat preview, as the bot will post them: { rank } for League of Legends,
 *  { rating, peak } for Chess.com ("1102", no thousands separator, as the API sends it). A value the player doesn't
 *  have (unranked, not rated) is left out, so the preview falls back to the sample for it. */
export function liveValues(found: LookupResponse): Record<string, string> {
  if (found.game === "lol") return found.rank === null ? {} : { rank: found.rank };
  const out: Record<string, string> = {};
  if (found.rating !== null) out.rating = String(found.rating);
  if (found.peak) out.peak = String(found.peak.rating);
  return out;
}

/** The game link, only if it's an https link to Chess.com: it comes from Chess.com's data and becomes an href. */
export function chessComGameUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase();
    return url.protocol === "https:" && (host === "chess.com" || host.endsWith(".chess.com")) ? url.href : null;
  } catch {
    return null;
  }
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
