import { beforeEach, describe, expect, it, vi } from "vitest";
import { lookupPlayer, lookupUrl, parseRetryAfter } from "./api";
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

const CHESS_BODY = { username: "nightowl", exists: true };

describe("lookupUrl", () => {
  it("puts /lookup in front of the League of Legends path the bot fetches", () => {
    expect(lookupUrl("lol", "NA", "Hide on bush#NA1")).toBe(`${BASE}/lookup/lol/Hide%20on%20bush%23NA1/na`);
  });

  it("checks a Chess.com username at /chesscom/{username}/exists", () => {
    expect(lookupUrl("chesscom", "Blitz", "nightowl")).toBe(`${BASE}/chesscom/nightowl/exists`);
    expect(lookupUrl("chesscom", "Rapid", "a(b)")).toBe(`${BASE}/chesscom/a%28b%29/exists`);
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

  it("maps the Chess.com exists answer to found or not-found", async () => {
    const fetch = fakeFetch(200, CHESS_BODY);
    expect(await lookupPlayer("chesscom", "Blitz", "NightOwl", { fetch })).toEqual({
      status: "found",
      game: "chesscom",
      scope: "blitz",
      player: "nightowl",
    });
    expect(fetch).toHaveBeenCalledWith(`${BASE}/chesscom/NightOwl/exists`, expect.anything());
    const missing = fakeFetch(200, { username: "nightowl2", exists: false });
    expect(await lookupPlayer("chesscom", "Blitz", "nightowl2", { fetch: missing })).toEqual({ status: "not-found" });
    for (const body of [{ username: "nightowl" }, { exists: true }, { username: "", exists: true }, "not json"]) {
      expect(await lookupPlayer("chesscom", "Blitz", "nightowl", { fetch: fakeFetch(200, body) })).toEqual({
        status: "unavailable",
        upstream: false,
      });
    }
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
