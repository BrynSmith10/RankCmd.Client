import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BOTS, FOSSABOT, NIGHTBOT, STREAMELEMENTS, findBot } from "./bots";
import {
  DEFAULT_API_BASE,
  apiBase,
  buildCommand,
  buildMessage,
  carryTemplate,
  isLive,
  liveVariablesIn,
  renderTemplate,
  splitCommand,
  unknownVariables,
  splitRiotId,
  valueUrl,
} from "./command";
import { CHESS_COM, GAMES, LEAGUE_OF_LEGENDS, findGame } from "./games";

const BASE = DEFAULT_API_BASE;

const preset = (game: typeof LEAGUE_OF_LEGENDS, id: string) => game.presets.find((p) => p.id === id)!.template;

/** Every URL inside a built command, whatever the bot's wrapper. */
function urlsIn(command: string): string[] {
  return [...command.matchAll(/\$\((?:urlfetch|customapi) (\S+?)\)/g)].map((m) => m[1]);
}

beforeEach(() => {
  // Ignore any local .env so the tests always see the default.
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

  it("makes every live variable one of the game's variables, with a sample value", () => {
    for (const game of GAMES) {
      for (const name of Object.keys(game.live)) {
        expect(game.variables).toContain(name);
        expect(game.sample[name]).toBeTruthy();
      }
    }
  });

  it("marks only the looked-up numbers as live", () => {
    expect(LEAGUE_OF_LEGENDS.variables.filter((v) => isLive("lol", v))).toEqual(["rank"]);
    expect(CHESS_COM.variables.filter((v) => isLive("chesscom", v))).toEqual(["rating", "peak"]);
    expect(isLive("lol", "constructor")).toBe(false);
  });

  it("falls back to the first game and bot for an unknown id", () => {
    expect(findGame("valorant")).toBe(LEAGUE_OF_LEGENDS);
    expect(findBot("moobot")).toBe(NIGHTBOT);
  });

  it("caps every add-command line at Twitch's 500 characters", () => {
    expect(BOTS.map((b) => b.limit)).toEqual([500, 500, 500]);
  });
});

describe("apiBase", () => {
  it("uses api.rankcmd.com/v1 when VITE_API_BASE is unset or blank", () => {
    expect(apiBase()).toBe("https://api.rankcmd.com/v1");
    vi.stubEnv("VITE_API_BASE", "   ");
    expect(apiBase()).toBe("https://api.rankcmd.com/v1");
  });

  it("reads VITE_API_BASE and drops trailing slashes", () => {
    vi.stubEnv("VITE_API_BASE", "https://api.example.test/v2/");
    expect(apiBase()).toBe("https://api.example.test/v2");
    expect(valueUrl("lol", "NA", "a#b", "rank")).toBe("https://api.example.test/v2/lol/na/a/b/solo");
  });
});

describe("renderTemplate", () => {
  it("uses the player's real values where given, and sample data for the rest", () => {
    const template = "{player} is {rating} in {mode}. Peak {peak}.";
    expect(renderTemplate(template, "chesscom", "Daily", "noynacs", { rating: "1102", peak: "1138" })).toBe(
      "noynacs is 1102 in Daily. Peak 1138.",
    );
    expect(renderTemplate(template, "chesscom", "Daily", "noynacs", { peak: "1138" })).toBe(
      "noynacs is 1482 in Daily. Peak 1138.",
    );
    // A real value can't replace a fixed one or a variable the game doesn't have.
    expect(renderTemplate("{player} {rank}", "chesscom", "Daily", "noynacs", { player: "x", rank: "y" })).toBe(
      "noynacs {rank}",
    );
  });

  it("lists the live variables a template uses", () => {
    expect(liveVariablesIn("{peak} {player} {rating} {peak} {rank}", "chesscom")).toEqual(["peak", "rating"]);
    expect(liveVariablesIn("{player} in {mode}", "chesscom")).toEqual([]);
  });

  describe("League of Legends", () => {
    it("fills each variable with the sample data, the scope and the player", () => {
      expect(renderTemplate("{player} {rank} {region} {game}", "lol", "NA", "Faker#NA1")).toBe(
        "Faker#NA1 Platinum II 63 LP NA League of Legends",
      );
    });

    it("keeps the # in a Riot ID", () => {
      expect(renderTemplate(preset(LEAGUE_OF_LEGENDS, "straight"), "lol", "NA", "Hide on bush#NA1")).toBe(
        "Hide on bush#NA1 is Platinum II 63 LP",
      );
    });

    it("uses the placeholder player and the first region when none are given", () => {
      expect(renderTemplate("{player} on {region}", LEAGUE_OF_LEGENDS)).toBe("nightowl#NA1 on NA");
      expect(renderTemplate("{player} on {region}", "lol", "", "")).toBe("nightowl#NA1 on NA");
    });

    it("keeps emoji", () => {
      expect(renderTemplate(preset(LEAGUE_OF_LEGENDS, "hype"), "lol")).toBe("🔥 Platinum II 63 LP 🔥");
      expect(renderTemplate("👑 {rank} 👨‍👩‍👧", "lol")).toBe("👑 Platinum II 63 LP 👨‍👩‍👧");
    });

    it("leaves {lp} and Chess.com variables as written", () => {
      expect(renderTemplate("{rank} / {lp} / {rating} / {peak} / {mode}", "lol")).toBe(
        "Platinum II 63 LP / {lp} / {rating} / {peak} / {mode}",
      );
    });
  });

  describe("Chess.com", () => {
    it("fills each variable with the sample data, the scope and the player", () => {
      expect(renderTemplate("{player} {rating} {peak} {mode} {game}", "chesscom", "Blitz", "hikaru")).toBe(
        "hikaru 1482 1560 Blitz Chess.com",
      );
    });

    it("uses the placeholder player and the first time control when none are given", () => {
      expect(renderTemplate(preset(CHESS_COM, "straight"), CHESS_COM)).toBe("nightowl is 1482 in Rapid");
    });

    it("keeps emoji, including variation selectors", () => {
      expect(renderTemplate(preset(CHESS_COM, "hype"), "chesscom", "Bullet")).toBe("♟️ Bullet 1482 · peak 1560 ♟️");
    });

    it("leaves League of Legends variables as written", () => {
      expect(renderTemplate("{rating} / {rank} / {region}", "chesscom")).toBe("1482 / {rank} / {region}");
    });
  });

  it("does not treat object keys or non-variables as variables", () => {
    expect(renderTemplate("{constructor} {toString} {} { rank } {{rank}}", "lol")).toBe(
      "{constructor} {toString} {} { rank } {Platinum II 63 LP}",
    );
  });

  it("puts a line break's text on one line, as chat will", () => {
    expect(renderTemplate("{rank}  \n\n  gg\r\nwp", "lol")).toBe("Platinum II 63 LP gg wp");
  });

  it("returns an empty string for an empty or missing template", () => {
    expect(renderTemplate("", "lol")).toBe("");
    expect(renderTemplate(undefined, "chesscom")).toBe("");
  });
});

describe("splitRiotId", () => {
  it("splits a Riot ID at the #", () => {
    expect(splitRiotId("Hide on bush#KR1")).toEqual({ gameName: "Hide on bush", tagLine: "KR1" });
    expect(splitRiotId(" name # tag ")).toEqual({ gameName: "name", tagLine: "tag" });
    expect(splitRiotId("noTag")).toEqual({ gameName: "noTag", tagLine: "" });
  });
});

describe("valueUrl", () => {
  it("builds the League of Legends rank URL as lol/{region}/{gameName}/{tagLine}/solo, split at the #", () => {
    expect(valueUrl("lol", "NA", "Faker#NA1", "rank")).toBe(`${BASE}/lol/na/Faker/NA1/solo`);
    expect(valueUrl("lol", "NA", " Faker # NA1 ", "rank")).toBe(`${BASE}/lol/na/Faker/NA1/solo`);
  });

  it("puts the League of Legends queue last, Solo/Duo unless it's a queue the game has", () => {
    expect(valueUrl("lol", "NA", "Faker#NA1", "rank", "flex")).toBe(`${BASE}/lol/na/Faker/NA1/flex`);
    expect(valueUrl("lol", "NA", "Faker#NA1", "rank", "solo")).toBe(`${BASE}/lol/na/Faker/NA1/solo`);
    expect(valueUrl("lol", "NA", "Faker#NA1", "rank", "aram")).toBe(`${BASE}/lol/na/Faker/NA1/solo`);
    expect(valueUrl("lol", "NA", "Faker#NA1", "rank", "")).toBe(`${BASE}/lol/na/Faker/NA1/solo`);
  });

  it("leaves the queue out of Chess.com URLs", () => {
    expect(valueUrl("chesscom", "Blitz", "hikaru", "rating", "flex")).toBe(`${BASE}/chesscom/hikaru/blitz`);
  });

  it("sends each League of Legends region lowercased", () => {
    expect(valueUrl("lol", "EUW", "a#b", "rank")).toBe(`${BASE}/lol/euw/a/b/solo`);
    expect(valueUrl("lol", "EUNE", "a#b", "rank")).toBe(`${BASE}/lol/eune/a/b/solo`);
    expect(valueUrl("lol", "KR", "Faker#KR1", "rank")).toBe(`${BASE}/lol/kr/Faker/KR1/solo`);
  });

  it("builds the Chess.com rating URL with the time control lowercased, and ?peak=true for the peak", () => {
    expect(valueUrl("chesscom", "Blitz", "magnus_carlsen", "rating")).toBe(`${BASE}/chesscom/magnus_carlsen/blitz`);
    expect(valueUrl("chesscom", "Blitz", "magnus_carlsen", "peak")).toBe(`${BASE}/chesscom/magnus_carlsen/blitz?peak=true`);
  });

  it("encodes spaces and non-ASCII in a Riot ID, each part as a single path segment", () => {
    const url = new URL(valueUrl("lol", "NA", "Hide on bush#NA1", "rank"));
    expect(url.pathname).toBe("/v1/lol/na/Hide%20on%20bush/NA1/solo");
    expect(url.hash).toBe("");
    expect(decodeURIComponent(url.pathname.split("/")[4])).toBe("Hide on bush");

    const accented = new URL(valueUrl("lol", "NA", "Señor Ñandú#NA1", "rank"));
    expect(decodeURIComponent(accented.pathname.split("/")[4])).toBe("Señor Ñandú");
  });

  it("encodes characters that would break the bot's $( … ) wrapper", () => {
    expect(valueUrl("lol", "NA", "a (b)!'*#c/d", "rank")).toBe(`${BASE}/lol/na/a%20%28b%29%21%27%2A/c%2Fd/solo`);
  });

  it("uses the first scope and the placeholder player when none are given", () => {
    expect(valueUrl("lol", undefined, undefined, "rank")).toBe(`${BASE}/lol/na/nightowl/NA1/solo`);
    expect(valueUrl(CHESS_COM, "", "", "rating")).toBe(`${BASE}/chesscom/nightowl/rapid`);
  });

  it("throws for a variable that isn't live", () => {
    expect(() => valueUrl("lol", "NA", "a#b", "player")).toThrow();
    expect(() => valueUrl("lol", "NA", "a#b", "lp")).toThrow();
    expect(() => valueUrl("chesscom", "Rapid", "a", "rank")).toThrow();
  });
});

describe("buildMessage", () => {
  it("writes in the fixed values and fetches each live one where it sits", () => {
    expect(
      buildMessage({ game: "chesscom", bot: NIGHTBOT, scope: "Blitz", player: "nightowl", template: preset(CHESS_COM, "hype") }),
    ).toBe(
      `♟️ Blitz $(urlfetch ${BASE}/chesscom/nightowl/blitz) · peak $(urlfetch ${BASE}/chesscom/nightowl/blitz?peak=true) ♟️`,
    );
  });

  it("fetches a live variable once per use", () => {
    const message = buildMessage({ game: "lol", bot: FOSSABOT, player: "a#b", template: "{rank} {rank}" });
    expect(urlsIn(message)).toEqual([`${BASE}/lol/na/a/b/solo`, `${BASE}/lol/na/a/b/solo`]);
  });

  it("fetches the rank from the queue picked", () => {
    expect(buildMessage({ game: "lol", bot: NIGHTBOT, scope: "EUW", queue: "flex", player: "a#b", template: "{rank}" })).toBe(
      `$(urlfetch ${BASE}/lol/euw/a/b/flex)`,
    );
  });

  it("uses playerName for {player} and player for the URL", () => {
    expect(
      buildMessage({ game: "lol", bot: NIGHTBOT, player: "nightowl#na1", playerName: "NightOwl#NA1", template: "{player}: {rank}" }),
    ).toBe(`NightOwl#NA1: $(urlfetch ${BASE}/lol/na/nightowl/na1/solo)`);
  });

  it("writes the region, time control and game name as text", () => {
    expect(buildMessage({ game: "lol", bot: NIGHTBOT, player: "a#b", template: "{region} {game}" })).toBe("NA League of Legends");
    expect(buildMessage({ game: "chesscom", bot: NIGHTBOT, scope: "Daily", player: "a", template: "{mode} {game}" })).toBe(
      "Daily Chess.com",
    );
  });

  it("leaves variables the game doesn't have as written", () => {
    expect(buildMessage({ game: "chesscom", bot: NIGHTBOT, player: "a", template: "{rank} {lp} {bogus}" })).toBe(
      "{rank} {lp} {bogus}",
    );
  });

  it("keeps a message with no live variables as plain text", () => {
    expect(buildMessage({ game: "lol", bot: NIGHTBOT, player: "a#b", template: "gg (wp) :)" })).toBe("gg (wp) :)");
  });

  it("puts a multi-line message on one line", () => {
    expect(buildMessage({ game: "lol", bot: NIGHTBOT, player: "a#b", template: "gg\nwp" })).toBe("gg wp");
  });
});

describe("buildCommand", () => {
  const lolUrl = `${BASE}/lol/na/Faker/NA1/solo`;
  const rating = `${BASE}/chesscom/hikaru/bullet`;
  const peak = `${BASE}/chesscom/hikaru/bullet?peak=true`;
  const lol = { game: "lol", scope: "NA", player: "Faker#NA1", template: "{player} is {rank}" } as const;
  const chess = { game: "chesscom", scope: "Bullet", player: "hikaru", template: "{rating} in {mode}, peak {peak}" } as const;

  const cases = [
    {
      bot: NIGHTBOT,
      lol: `!commands add !rank Faker#NA1 is $(urlfetch ${lolUrl})`,
      chess: `!commands add !rank $(urlfetch ${rating}) in Bullet, peak $(urlfetch ${peak})`,
    },
    {
      bot: STREAMELEMENTS,
      lol: `!command add !rank Faker#NA1 is $(customapi ${lolUrl})`,
      chess: `!command add !rank $(customapi ${rating}) in Bullet, peak $(customapi ${peak})`,
    },
    {
      bot: FOSSABOT,
      lol: `!addcmd rank Faker#NA1 is $(customapi ${lolUrl})`,
      chess: `!addcmd rank $(customapi ${rating}) in Bullet, peak $(customapi ${peak})`,
    },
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

      it("starts with the bot's keyword", () => {
        expect(buildCommand({ ...lol, bot: c.bot }).startsWith(`${c.bot.keyword()} `)).toBe(true);
      });

      it("adds the command under the streamer's name, !rank when there is none", () => {
        const named = buildCommand({ ...lol, bot: c.bot, commandName: "leaguerank" });
        expect(named).toBe(c.lol.replace(c.bot.keyword("rank"), c.bot.keyword("leaguerank")));
        expect(buildCommand({ ...lol, bot: c.bot, commandName: "" })).toBe(c.lol);
      });

      it("keeps a Riot ID with spaces recoverable from the URL", () => {
        const command = buildCommand({ game: "lol", bot: c.bot, player: "Hide on bush#NA1", template: "{rank}" });
        const [url] = urlsIn(command);
        expect(decodeURIComponent(new URL(url).pathname)).toBe("/v1/lol/na/Hide on bush/NA1/solo");
      });

      it("fetches one URL per live variable in every preset, each a single token", () => {
        for (const game of GAMES) {
          for (const p of game.presets) {
            const command = buildCommand({ game, bot: c.bot, player: game.placeholder, template: p.template });
            const live = [...p.template.matchAll(/\{(\w+)\}/g)].filter(([, v]) => isLive(game, v));
            expect(urlsIn(command)).toHaveLength(live.length);
            for (const url of urlsIn(command)) expect(url).not.toMatch(/[\s#(){}!'*]/);
          }
        }
      });
    });
  }
});

describe("unknownVariables", () => {
  it("finds League of Legends variables in a Chess.com message", () => {
    expect(unknownVariables(preset(LEAGUE_OF_LEGENDS, "humble"), "chesscom")).toEqual(["rank"]);
    expect(unknownVariables("{player} is {rank} on {region}", CHESS_COM)).toEqual(["rank", "region"]);
  });

  it("finds Chess.com variables in a League of Legends message", () => {
    expect(unknownVariables(preset(CHESS_COM, "hype"), "lol")).toEqual(["mode", "rating", "peak"]);
    expect(unknownVariables("{rank} {peak}", LEAGUE_OF_LEGENDS)).toEqual(["peak"]);
  });

  it("treats {lp} as unknown, since {rank} includes the LP", () => {
    expect(unknownVariables("{rank} ({lp})", "lol")).toEqual(["lp"]);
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
    expect(carryTemplate("🔥 {rank} 🔥", "lol", "chesscom")).toBe("♟️ {mode} {rating} · peak {peak} ♟️");
  });

  it("keeps a custom message as written, so unknownVariables can warn", () => {
    const custom = "👑 {player} sits at {rank} 👑";
    expect(carryTemplate(custom, "lol", "chesscom")).toBe(custom);
    expect(unknownVariables(carryTemplate(custom, "lol", "chesscom"), "chesscom")).toEqual(["rank"]);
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

describe("splitCommand", () => {
  for (const bot of BOTS) {
    it(`takes "${bot.keyword()}" as the ${bot.name} keyword, not the message after it`, () => {
      const command = buildCommand({ game: "lol", bot, template: "{player} is {rank} in {region}" });
      const { head, tail } = splitCommand(command, bot.keyword());
      expect(head).toBe(bot.keyword());
      expect(head + tail).toBe(command);
      expect(tail.startsWith(" nightowl#NA1 is ")).toBe(true);
    });
  }

  it("has no keyword for an empty string or one that doesn't start with it", () => {
    expect(splitCommand("", NIGHTBOT.keyword())).toEqual({ head: "", tail: "" });
    expect(splitCommand("hello there", NIGHTBOT.keyword())).toEqual({ head: "", tail: "hello there" });
    expect(splitCommand("!commands add !ranked x", NIGHTBOT.keyword())).toEqual({ head: "", tail: "!commands add !ranked x" });
  });
});
