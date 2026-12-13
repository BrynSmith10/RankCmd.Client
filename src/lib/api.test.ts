import { beforeEach, describe, expect, it, vi } from "vitest";
import { chessComGameUrl, liveValues, lookupPlayer, lookupUrl, parseRetryAfter } from "./api";
import { DEFAULT_API_BASE } from "./command";

const BASE = DEFAULT_API_BASE;

beforeEach(() => {
  vi.stubEnv("VITE_API_BASE", "");
});

/** A fetch that always answers with this status, body and headers, and records the URL it was asked for. */
function fakeFetch(status: number, body: unknown = {}, headers: Record<string, string> = {}) {
  return vi.fn<typeof fetch>(async () =>
    new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers }),
  );
}

const LOL_BODY = {
  game: "lol",
  scope: "na",
  player: "NightOwl#NA1",
  variables: { rank: "Platinum II 63 LP" },
};

const GAME_URL = "https://www.chess.com/game/live/123456789";
const CURRENT = { username: "nightowl", rankType: "Blitz", peak: false, rating: 1482, date: "2026-12-01T00:00:00+00:00" };
const PEAK = { ...CURRENT, peak: true, rating: 1560, game: GAME_URL };
const NOT_RATED = { title: "No rating.", status: 404, detail: "nightowl has no blitz rating on Chess.com." };
const NO_PLAYER = { title: "Player not found.", status: 404, detail: "There's no Chess.com account named 'x'." };

/** A fetch for the Chess.com check: `current` answers the plain URL, `peak` the ?peak=true one. */
function chessFetch(current: [number, unknown], peak: [number, unknown]) {
  return vi.fn<typeof fetch>(async (input) => {
    const [status, body] = String(input).endsWith("?peak=true") ? peak : current;
    return new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
  });
}

describe("lookupUrl", () => {
  it("puts /lookup in front of the League of Legends path the bot fetches", () => {
    expect(lookupUrl("lol", "NA", "Hide on bush#NA1")).toBe(`${BASE}/lookup/lol/Hide%20on%20bush%23NA1/na`);
  });

  it("asks for a Chess.com rating at /chesscom/{username}/{scope}, with ?peak=true for the peak", () => {
    expect(lookupUrl("chesscom", "Blitz", "nightowl")).toBe(`${BASE}/chesscom/nightowl/blitz`);
    expect(lookupUrl("chesscom", "Rapid", "a(b)", { peak: true })).toBe(`${BASE}/chesscom/a%28b%29/rapid?peak=true`);
  });

  it("uses VITE_API_BASE", () => {
    vi.stubEnv("VITE_API_BASE", "https://api.example.test/v2/");
    expect(lookupUrl("lol", "NA", "a#b")).toBe("https://api.example.test/v2/lookup/lol/a%23b/na");
  });
});

describe("lookupPlayer", () => {
  it("returns the canonical name and variables on a 200", async () => {
    const fetch = fakeFetch(200, LOL_BODY);
    expect(await lookupPlayer("lol", "NA", "nightowl#na1", { fetch })).toEqual({ status: "found", ...LOL_BODY });
    expect(fetch).toHaveBeenCalledWith(`${BASE}/lookup/lol/nightowl%23na1/na`, expect.anything());
  });

  it("asks Chess.com for the current and peak rating together", async () => {
    const fetch = chessFetch([200, CURRENT], [200, PEAK]);
    expect(await lookupPlayer("chesscom", "Blitz", "nightowl", { fetch })).toEqual({
      status: "found",
      game: "chesscom",
      scope: "blitz",
      player: "nightowl",
      rating: 1482,
      peak: { rating: 1560, gameUrl: GAME_URL },
    });
    expect(fetch).toHaveBeenCalledWith(`${BASE}/chesscom/nightowl/blitz`, expect.anything());
    expect(fetch).toHaveBeenCalledWith(`${BASE}/chesscom/nightowl/blitz?peak=true`, expect.anything());
  });

  it("treats a Chess.com member with no rating as found, not rated", async () => {
    const fetch = chessFetch([404, NOT_RATED], [404, NOT_RATED]);
    expect(await lookupPlayer("chesscom", "Daily", "nightowl", { fetch })).toEqual({
      status: "found",
      game: "chesscom",
      scope: "daily",
      player: "nightowl",
      rating: null,
      peak: null,
    });
    const peakOnly = await lookupPlayer("chesscom", "Blitz", "nightowl", { fetch: chessFetch([404, NOT_RATED], [200, PEAK]) });
    expect(peakOnly).toMatchObject({ status: "found", rating: null, peak: { rating: 1560 } });
  });

  it("is not-found only when Chess.com has no such member", async () => {
    expect(
      await lookupPlayer("chesscom", "Blitz", "x", { fetch: chessFetch([404, NO_PLAYER], [404, NO_PLAYER]) }),
    ).toEqual({ status: "not-found" });
    // A 404 without the "No rating." title reads as not-found too.
    expect(await lookupPlayer("chesscom", "Blitz", "x", { fetch: chessFetch([404, ""], [404, ""]) })).toEqual({
      status: "not-found",
    });
  });

  it("reads the bare rating the live API answers with", async () => {
    const fetch = chessFetch([200, 1102], [200, 1138]);
    expect(await lookupPlayer("chesscom", "Daily", "noynacs", { fetch })).toEqual({
      status: "found",
      game: "chesscom",
      scope: "daily",
      player: "noynacs",
      rating: 1102,
      peak: { rating: 1138, gameUrl: null },
    });
  });

  it("drops a peak game link that isn't an https Chess.com URL", async () => {
    const fetch = chessFetch([200, CURRENT], [200, { ...PEAK, game: "javascript:alert(1)" }]);
    expect(await lookupPlayer("chesscom", "Blitz", "nightowl", { fetch })).toMatchObject({
      peak: { rating: 1560, gameUrl: null },
    });
    expect(chessComGameUrl(GAME_URL)).toBe(GAME_URL);
    expect(chessComGameUrl("https://chess.com/game/daily/1")).toBe("https://chess.com/game/daily/1");
    for (const bad of [undefined, "", "http://www.chess.com/game/live/1", "https://evilchess.com/x", "not a url"]) {
      expect(chessComGameUrl(bad)).toBeNull();
    }
  });

  it("is unavailable when a Chess.com answer doesn't match, and passes on either request's failure", async () => {
    for (const body of [{ username: "nightowl" }, { ...CURRENT, rating: "1,482" }, "not json"]) {
      expect(
        await lookupPlayer("chesscom", "Blitz", "nightowl", { fetch: chessFetch([200, body], [200, PEAK]) }),
      ).toEqual({ status: "unavailable", upstream: false });
    }
    expect(
      await lookupPlayer("chesscom", "Blitz", "nightowl", { fetch: chessFetch([200, CURRENT], [504, {}]) }),
    ).toEqual({ status: "unavailable", upstream: true });
  });

  it("gives the preview the real values a found player has, and leaves out the ones they don't", () => {
    const chess = { game: "chesscom", scope: "blitz", player: "nightowl" } as const;
    expect(liveValues({ ...chess, rating: 1482, peak: { rating: 1560, gameUrl: null } })).toEqual({
      rating: "1482",
      peak: "1560",
    });
    expect(liveValues({ ...chess, rating: null, peak: { rating: 1560, gameUrl: null } })).toEqual({ peak: "1560" });
    expect(liveValues({ ...chess, rating: null, peak: null })).toEqual({});
    expect(liveValues(LOL_BODY as Parameters<typeof liveValues>[0])).toEqual({ rank: "Platinum II 63 LP" });
  });

  it("drops fields the contract doesn't have", async () => {
    const body = { ...LOL_BODY, extra: 1, variables: { ...LOL_BODY.variables, peak: "Diamond IV" } };
    const result = await lookupPlayer("lol", "NA", "nightowl#NA1", { fetch: fakeFetch(200, body) });
    expect(result).toEqual({ status: "found", ...LOL_BODY });
  });

  it("is unavailable when a 200 doesn't match the contract", async () => {
    const unavailable = { status: "unavailable", upstream: false };
    const missingVar = { ...LOL_BODY, variables: { lp: "63 LP" } };
    const otherGame = { ...LOL_BODY, game: "chesscom" };
    for (const body of [missingVar, otherGame, { ...LOL_BODY, player: "" }, "not json"]) {
      expect(await lookupPlayer("lol", "NA", "nightowl#NA1", { fetch: fakeFetch(200, body) })).toEqual(unavailable);
    }
  });

  it("maps 404 to not-found", async () => {
    const fetch = fakeFetch(404, { error: { code: "player_not_found", message: "" } });
    expect(await lookupPlayer("lol", "NA", "nightowl#NA2", { fetch })).toEqual({ status: "not-found" });
  });

  it("maps 429 to rate-limited, with Retry-After in seconds", async () => {
    const fetch = fakeFetch(429, {}, { "Retry-After": "30" });
    expect(await lookupPlayer("lol", "NA", "x#9", { fetch })).toEqual({ status: "rate-limited", retryAfter: 30 });
    expect(await lookupPlayer("lol", "NA", "x#9", { fetch: fakeFetch(429) })).toEqual({
      status: "rate-limited",
      retryAfter: null,
    });
  });

  it("maps 502, 503 and 504 to an upstream outage and anything else to the API being unreachable", async () => {
    for (const status of [502, 503, 504]) {
      expect(await lookupPlayer("chesscom", "Rapid", "x", { fetch: fakeFetch(status) })).toEqual({
        status: "unavailable",
        upstream: true,
      });
    }
    for (const status of [400, 500]) {
      expect(await lookupPlayer("chesscom", "Rapid", "x", { fetch: fakeFetch(status) })).toEqual({
        status: "unavailable",
        upstream: false,
      });
    }
    const offline = vi.fn<typeof fetch>(async () => {
      throw new TypeError("Failed to fetch");
    });
    expect(await lookupPlayer("chesscom", "Rapid", "x", { fetch: offline })).toEqual({
      status: "unavailable",
      upstream: false,
    });
  });

  it("rejects when aborted, so a newer check can take over", async () => {
    const ctrl = new AbortController();
    const hang = vi.fn<typeof fetch>(
      (_, init) => new Promise((_, reject) => init?.signal?.addEventListener("abort", () => reject(init.signal!.reason))),
    );
    const pending = lookupPlayer("lol", "NA", "x#1", { fetch: hang, signal: ctrl.signal });
    ctrl.abort();
    await expect(pending).rejects.toThrow();
  });

  it("gives up after the timeout and says the lookup couldn't be reached", async () => {
    const hang = vi.fn<typeof fetch>(
      (_, init) => new Promise((_, reject) => init?.signal?.addEventListener("abort", () => reject(init.signal!.reason))),
    );
    expect(await lookupPlayer("chesscom", "Blitz", "x", { fetch: hang, timeoutMs: 20 })).toEqual({
      status: "unavailable",
      upstream: false,
    });
    expect(await lookupPlayer("lol", "NA", "x#1", { fetch: hang, timeoutMs: 20 })).toEqual({
      status: "unavailable",
      upstream: false,
    });
  });
});

describe("parseRetryAfter", () => {
  it("reads seconds or an HTTP date", () => {
    const now = Date.parse("2026-12-10T12:00:00Z");
    expect(parseRetryAfter("30")).toBe(30);
    expect(parseRetryAfter(" 0 ")).toBe(0);
    expect(parseRetryAfter("Thu, 10 Dec 2026 12:01:30 GMT", now)).toBe(90);
    expect(parseRetryAfter("Thu, 10 Dec 2026 11:00:00 GMT", now)).toBe(0);
  });

  it("is null when missing or unreadable", () => {
    expect(parseRetryAfter(null)).toBeNull();
    expect(parseRetryAfter("")).toBeNull();
    expect(parseRetryAfter("soon")).toBeNull();
    expect(parseRetryAfter("-5")).toBeNull();
  });
});
