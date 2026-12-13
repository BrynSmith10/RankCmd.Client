/* A stand-in for the League of Legends lookup until that backend exists. Used when VITE_USE_MOCK_API=true.
   Chess.com isn't mocked: api.ts always sends its check to the API's /chesscom/{username}/{scope}.
   It's a fetch() that answers like docs/api-contract.md, so api.ts runs its real status handling and parsing:

   - a player ending in "2": 404
   - a player ending in "9": 429 with Retry-After: 30
   - anyone else: 200 with the game's sample numbers. A Riot ID comes back with its tag in uppercase,
     to stand in for the canonical name.

   Every answer comes after a short delay, so the loading state shows.
   To remove the mock: delete this file and the VITE_USE_MOCK_API branch in api.ts. */

import { GAMES } from "./games";

const DELAY_MS = 700;
const RETRY_AFTER_SECONDS = 30;

export const mockFetch: typeof fetch = async (input, init) => {
  const href = input instanceof Request ? input.url : String(input);
  await delay(DELAY_MS, init?.signal ?? undefined);

  // /lookup/{game}/{player}/{scope}
  const match = /\/lookup\/([^/]+)\/([^/]+)\/([^/?]+)$/.exec(new URL(href, "http://mock.invalid").pathname);
  const game = match ? GAMES.find((g) => g.id === match[1]) : undefined;
  if (!match || !game) return json(400, error("bad_request", "Unknown game."));

  const player = decodeURIComponent(match[2]);
  const scope = decodeURIComponent(match[3]);
  const scopeLabel = game.scopes.find((s) => s.toLowerCase() === scope) ?? scope;

  if (player.endsWith("2")) {
    const message = game.riotId
      ? `No player called ${player} in ${scopeLabel}.`
      : `No Chess.com member called ${player}.`;
    return json(404, error("player_not_found", message));
  }
  if (player.endsWith("9")) {
    return json(429, error("rate_limited", `Too many lookups. Try again in ${RETRY_AFTER_SECONDS} seconds.`), {
      "Retry-After": String(RETRY_AFTER_SECONDS),
    });
  }

  return json(200, {
    game: game.id,
    scope,
    player: game.riotId ? player.replace(/#(.*)$/, (_, tag: string) => `#${tag.toUpperCase()}`) : player,
    variables: { ...game.sample },
  });
};

function error(code: string, message: string) {
  return { error: { code, message } };
}

function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}
