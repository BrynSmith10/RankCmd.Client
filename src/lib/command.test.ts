import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BOTS, FOSSABOT, NIGHTBOT, STREAMELEMENTS, findBot, measure } from "./bots";
import {
  PLACEHOLDER_API_BASE,
  apiBase,
  buildCommand,
  buildUrl,
  carryTemplate,
  renderTemplate,
  splitCommand,
  unknownVariables,
} from "./command";
import { CHESS_COM, GAMES, LEAGUE_OF_LEGENDS, findGame } from "./games";

const BASE = PLACEHOLDER_API_BASE;

const preset = (game: typeof LEAGUE_OF_LEGENDS, id: string) => game.presets.find((p) => p.id === id)!.template;

/** Pull the API URL back out of a built command, whatever the bot's wrapper. */
function urlFromCommand(command: string): string {
  const match = /(https?:\/\/\S+?)(?:\)|\})$/.exec(command);
  if (!match) throw new Error(`No URL in ${command}`);
  return match[1];
}

beforeEach(() => {
  // Ignore any local .env so the tests always see the placeholder.
  vi.stubEnv("VITE_API_BASE", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("catalog", () => {
  it("has only the launch games and bots", () => {
    expect(GAMES.map((g) => g.id)).toEqual(["lol", "chesscom"]);
    expect(BOTS.map((b) => b.id)).toEqual(["nightbot", "streamelements", "fossabot"]);
  });

  it("gives every game Straight, Hype and Humble presets that use only its own variables", () => {
    for (const game of GAMES) {
      expect(game.presets.map((p) => p.id)).toEqual(["straight", "hype", "humble"]);
      for (const p of game.presets) expect(unknownVariables(p.template, game)).toEqual([]);
    }
  });

  it("falls back to the first game and bot for an unknown id", () => {
    expect(findGame("valorant")).toBe(LEAGUE_OF_LEGENDS);
    expect(findBot("moobot")).toBe(NIGHTBOT);
  });
});

describe("apiBase", () => {
  it("uses the placeholder when VITE_API_BASE is unset or blank", () => {
    expect(apiBase()).toBe("https://api.rankcommand.example/v1");
    vi.stubEnv("VITE_API_BASE", "   ");
    expect(apiBase()).toBe("https://api.rankcommand.example/v1");
  });

  it("reads VITE_API_BASE and drops trailing slashes", () => {
    vi.stubEnv("VITE_API_BASE", "https://api.example.test/v2/");
    expect(apiBase()).toBe("https://api.example.test/v2");
    expect(buildUrl("lol", "NA", "a#b", "")).toBe("https://api.example.test/v2/lol/na/a%23b?msg=");
  });
});

describe("renderTemplate", () => {
  describe("League of Legends", () => {
    it("fills each variable with the sample data, the scope and the player", () => {
      expect(
        renderTemplate("{player} {rank} {lp} {wins} {losses} {winrate} {region} {game}", "lol", "EUW", "Faker#KR1"),
      ).toBe("Faker#KR1 Platinum II 63 LP 48 41 54% EUW League of Legends");
    });

    it("keeps the # in a Riot ID", () => {
      expect(renderTemplate(preset(LEAGUE_OF_LEGENDS, "straight"), "lol", "KR", "Hide on bush#KR1")).toBe(
        "Hide on bush#KR1 is Platinum II (63 LP)",
      );
    });

    it("uses the placeholder player and the first region when none are given", () => {
      expect(renderTemplate("{player} on {region}", LEAGUE_OF_LEGENDS)).toBe("nightowl#NA1 on NA");
      expect(renderTemplate("{player} on {region}", "lol", "", "")).toBe("nightowl#NA1 on NA");
    });

    it("keeps emoji", () => {
      expect(renderTemplate(preset(LEAGUE_OF_LEGENDS, "hype"), "lol")).toBe("🔥 Platinum II · 63 LP · 54% win rate 🔥");
      expect(renderTemplate("👑 {rank} 👨‍👩‍👧 {lp}", "lol")).toBe("👑 Platinum II 👨‍👩‍👧 63 LP");
    });

    it("leaves Chess.com variables as written", () => {
      expect(renderTemplate("{rank} / {rating} / {peak} / {mode} / {draws}", "lol")).toBe(
        "Platinum II / {rating} / {peak} / {mode} / {draws}",
      );
    });
  });

  describe("Chess.com", () => {
    it("fills each variable with the sample data, the scope and the player", () => {
      expect(
        renderTemplate("{player} {rating} {peak} {wins} {losses} {draws} {winrate} {mode} {game}", "chesscom", "Blitz", "hikaru"),
      ).toBe("hikaru 1,482 1,560 210 180 12 52% Blitz Chess.com");
    });

    it("uses the placeholder player and the first time control when none are given", () => {
      expect(renderTemplate(preset(CHESS_COM, "straight"), CHESS_COM)).toBe("nightowl is 1,482 in Rapid");
    });

    it("keeps emoji, including variation selectors", () => {
      expect(renderTemplate(preset(CHESS_COM, "hype"), "chesscom", "Bullet")).toBe("♟️ Bullet 1,482 · peak 1,560 ♟️");
    });

    it("leaves League of Legends variables as written", () => {
      expect(renderTemplate("{rating} / {rank} / {lp} / {region}", "chesscom")).toBe("1,482 / {rank} / {lp} / {region}");
    });
  });

  it("does not treat object keys or non-variables as variables", () => {
    expect(renderTemplate("{constructor} {toString} {} { rank } {{rank}}", "lol")).toBe(
      "{constructor} {toString} {} { rank } {Platinum II}",
    );
  });

  it("returns an empty string for an empty or missing template", () => {
    expect(renderTemplate("", "lol")).toBe("");
    expect(renderTemplate(undefined, "chesscom")).toBe("");
  });
});

describe("buildUrl", () => {
  it("builds a League of Legends URL with the # in the Riot ID encoded", () => {
    expect(buildUrl("lol", "EUW", "Faker#KR1", "{player} is {rank}")).toBe(
      `${BASE}/lol/euw/Faker%23KR1?msg=%7Bplayer%7D%20is%20%7Brank%7D`,
    );
  });

  it("encodes spaces and non-ASCII in a Riot ID as a single path segment", () => {
    const url = new URL(buildUrl("lol", "KR", "Hide on bush#KR1", ""));
    expect(url.pathname).toBe("/v1/lol/kr/Hide%20on%20bush%23KR1");
    expect(url.hash).toBe("");
    expect(decodeURIComponent(url.pathname.split("/").at(-1)!)).toBe("Hide on bush#KR1");

    const accented = new URL(buildUrl("lol", "EUW", "Señor Ñandú#EUW", ""));
    expect(decodeURIComponent(accented.pathname.split("/").at(-1)!)).toBe("Señor Ñandú#EUW");
  });

  it("builds a Chess.com URL with the time control lowercased", () => {
    expect(buildUrl("chesscom", "Blitz", "magnus_carlsen", "{rating}")).toBe(
      `${BASE}/chesscom/blitz/magnus_carlsen?msg=%7Brating%7D`,
    );
  });

  it("uses the first scope and the placeholder player when none are given", () => {
    expect(buildUrl("lol", undefined, undefined, undefined)).toBe(`${BASE}/lol/na/nightowl%23NA1?msg=`);
    expect(buildUrl(CHESS_COM, "", "", "")).toBe(`${BASE}/chesscom/rapid/nightowl?msg=`);
  });

  it("round-trips templates with emoji", () => {
    for (const template of [
      preset(LEAGUE_OF_LEGENDS, "hype"),
      preset(CHESS_COM, "hype"),
      "👑 {rank} 👨‍👩‍👧 {lp} 🏳️‍🌈",
    ]) {
      const url = buildUrl("lol", "NA", "nightowl#NA1", template);
      expect(new URL(url).searchParams.get("msg")).toBe(template);
    }
    expect(buildUrl("lol", "NA", "a#b", "🔥 {rank}")).toBe(`${BASE}/lol/na/a%23b?msg=%F0%9F%94%A5%20%7Brank%7D`);
  });

  it("round-trips characters that mean something in a URL", () => {
    const template = "W+L & #1 = 100% ? {wins}/{losses}";
    expect(new URL(buildUrl("chesscom", "Daily", "nightowl", template)).searchParams.get("msg")).toBe(template);
  });

  it("encodes brackets, parentheses and whitespace so the bot wrapper stays intact", () => {
    for (const game of GAMES) {
      for (const p of game.presets) {
        const url = buildUrl(game, game.scopes[0], "Hide on bush#KR1", `${p.template} :) (gg) {x}\n!'*`);
        expect(url).not.toMatch(/[\s#(){}!'*]/);
      }
    }
    expect(buildUrl("lol", "NA", "a#b", "({lp})")).toBe(`${BASE}/lol/na/a%23b?msg=%28%7Blp%7D%29`);
  });
});

describe("buildCommand", () => {
  const lolUrl = `${BASE}/lol/euw/Faker%23KR1?msg=%7Bplayer%7D%20is%20%7Brank%7D`;
  const chessUrl = `${BASE}/chesscom/bullet/hikaru?msg=%7Brating%7D%20in%20%7Bmode%7D`;
  const lol = { game: "lol", scope: "EUW", player: "Faker#KR1", template: "{player} is {rank}" } as const;
  const chess = { game: "chesscom", scope: "Bullet", player: "hikaru", template: "{rating} in {mode}" } as const;

  const cases = [
    { bot: NIGHTBOT, lol: `!commands add !rank $(urlfetch ${lolUrl})`, chess: `!commands add !rank $(urlfetch ${chessUrl})` },
    { bot: STREAMELEMENTS, lol: `!command add !rank $(customapi ${lolUrl})`, chess: `!command add !rank $(customapi ${chessUrl})` },
    { bot: FOSSABOT, lol: `!addcmd rank $(customapi ${lolUrl})`, chess: `!addcmd rank $(customapi ${chessUrl})` },
  ];

  for (const c of cases) {
    describe(c.bot.name, () => {
      it("builds the League of Legends command", () => {
        expect(buildCommand({ ...lol, bot: c.bot })).toBe(c.lol);
      });

      it("builds the Chess.com command", () => {
        expect(buildCommand({ ...chess, bot: c.bot })).toBe(c.chess);
      });

      it("accepts the bot id and game objects", () => {
        expect(buildCommand({ ...lol, game: LEAGUE_OF_LEGENDS, bot: c.bot.id })).toBe(c.lol);
        expect(buildCommand({ ...chess, game: CHESS_COM, bot: c.bot.id })).toBe(c.chess);
      });

      it("keeps a Riot ID with # and an emoji template recoverable from the command", () => {
        const template = preset(LEAGUE_OF_LEGENDS, "hype");
        const url = new URL(urlFromCommand(buildCommand({ game: "lol", bot: c.bot, scope: "OCE", player: "Hide on bush#KR1", template })));
        expect(decodeURIComponent(url.pathname)).toBe("/v1/lol/oce/Hide on bush#KR1");
        expect(url.searchParams.get("msg")).toBe(template);
      });

      it("keeps a Chess.com emoji template recoverable from the command", () => {
        const template = preset(CHESS_COM, "hype");
        const url = new URL(urlFromCommand(buildCommand({ game: "chesscom", bot: c.bot, scope: "Daily", player: "nightowl", template })));
        expect(url.pathname).toBe("/v1/chesscom/daily/nightowl");
        expect(url.searchParams.get("msg")).toBe(template);
      });

      it("keeps every preset's command in one piece", () => {
        for (const game of GAMES) {
          for (const p of game.presets) {
            const command = buildCommand({ game, bot: c.bot, player: game.placeholder, template: p.template });
            expect(command.split(/\s+/)).toHaveLength(c.bot.build("x").split(/\s+/).length);
            expect(new URL(urlFromCommand(command)).searchParams.get("msg")).toBe(p.template);
          }
        }
      });
    });
  }
});

describe("unknownVariables", () => {
  it("finds League of Legends variables in a Chess.com message", () => {
    expect(unknownVariables(preset(LEAGUE_OF_LEGENDS, "humble"), "chesscom")).toEqual(["rank", "lp"]);
    expect(unknownVariables("{player} is {rank} ({lp}) on {region}", CHESS_COM)).toEqual(["rank", "lp", "region"]);
  });

  it("finds Chess.com variables in a League of Legends message", () => {
    expect(unknownVariables(preset(CHESS_COM, "hype"), "lol")).toEqual(["mode", "rating", "peak"]);
    expect(unknownVariables("{wins}W {losses}L {draws}D", LEAGUE_OF_LEGENDS)).toEqual(["draws"]);
  });

  it("lists each unknown variable once, in order of first use", () => {
    expect(unknownVariables("{lp} {rank} {lp} {rank} {bogus}", "chesscom")).toEqual(["lp", "rank", "bogus"]);
  });

  it("is case-sensitive", () => {
    expect(unknownVariables("{Rank} {rank}", "lol")).toEqual(["Rank"]);
  });

  it("ignores emoji and text that isn't a variable", () => {
    expect(unknownVariables("🔥 {} { rank } {rank-1} ♟️", "lol")).toEqual([]);
    expect(unknownVariables("", "chesscom")).toEqual([]);
    expect(unknownVariables(undefined, "lol")).toEqual([]);
  });
});

describe("carryTemplate", () => {
  it("turns each League of Legends preset into the same Chess.com preset, and back", () => {
    for (const id of ["straight", "hype", "humble"]) {
      const lol = preset(LEAGUE_OF_LEGENDS, id);
      const chess = preset(CHESS_COM, id);
      expect(carryTemplate(lol, "lol", "chesscom")).toBe(chess);
      expect(carryTemplate(chess, CHESS_COM, LEAGUE_OF_LEGENDS)).toBe(lol);
    }
  });

  it("carries the emoji Hype presets", () => {
    expect(carryTemplate("🔥 {rank} · {lp} · {winrate} win rate 🔥", "lol", "chesscom")).toBe(
      "♟️ {mode} {rating} · peak {peak} ♟️",
    );
  });

  it("keeps a custom message as written, so unknownVariables can warn", () => {
    const custom = "👑 {player} sits at {rank} ({lp}) 👑";
    expect(carryTemplate(custom, "lol", "chesscom")).toBe(custom);
    expect(unknownVariables(carryTemplate(custom, "lol", "chesscom"), "chesscom")).toEqual(["rank", "lp"]);
  });

  it("keeps an edited preset as written", () => {
    const edited = `${preset(LEAGUE_OF_LEGENDS, "straight")} gg`;
    expect(carryTemplate(edited, "lol", "chesscom")).toBe(edited);
  });

  it("does not match a preset from the other game", () => {
    const chessStraight = preset(CHESS_COM, "straight");
    expect(carryTemplate(chessStraight, "lol", "chesscom")).toBe(chessStraight);
  });

  it("returns the same preset when the game doesn't change", () => {
    const humble = preset(CHESS_COM, "humble");
    expect(carryTemplate(humble, "chesscom", "chesscom")).toBe(humble);
  });

  it("keeps an empty message empty", () => {
    expect(carryTemplate("", "lol", "chesscom")).toBe("");
  });
});

describe("bot limits", () => {
  it("matches each bot's documented reply limit", () => {
    expect(BOTS.map((b) => [b.id, b.limit, b.limitUnit])).toEqual([
      ["nightbot", 400, "characters"],
      ["streamelements", 400, "bytes"],
      ["fossabot", 500, "characters"],
    ]);
  });

  it("counts UTF-8 bytes for StreamElements and characters for the others", () => {
    const reply = "🔥 Diamond II · 75 LP 🔥";
    expect(measure(NIGHTBOT, reply)).toBe(reply.length);
    expect(measure(FOSSABOT, reply)).toBe(reply.length);
    expect(measure(STREAMELEMENTS, reply)).toBe(new TextEncoder().encode(reply).length);
    expect(measure(STREAMELEMENTS, reply)).toBeGreaterThan(reply.length);
    expect(measure(STREAMELEMENTS, "plain ascii")).toBe("plain ascii".length);
  });
});

describe("splitCommand", () => {
  const cases = [
    { bot: NIGHTBOT, head: "!commands add !rank" },
    { bot: STREAMELEMENTS, head: "!command add !rank" },
    { bot: FOSSABOT, head: "!addcmd rank" },
  ];
  for (const c of cases) {
    it(`takes "${c.head}" as the ${c.bot.name} keyword`, () => {
      const command = buildCommand({ game: "lol", bot: c.bot, template: "{player} is {rank} ({lp})" });
      const { head, tail } = splitCommand(command);
      expect(head).toBe(c.head);
      expect(head + tail).toBe(command);
      expect(tail.startsWith(" ")).toBe(true);
    });
  }

  it("has no keyword for an empty or non-command string", () => {
    expect(splitCommand("")).toEqual({ head: "", tail: "" });
    expect(splitCommand("hello there")).toEqual({ head: "", tail: "hello there" });
  });
});
