import { describe, expect, it } from "vitest";

import { builderSchemas, chessComUsernameSchema, commandNameSchema, riotIdSchema } from "./schema";

const message = (r: { success: boolean; error?: { issues: { message: string }[] } }) => r.error?.issues[0]?.message;

describe("riotIdSchema", () => {
  it("accepts name#tag, trimmed, with spaces inside the name", () => {
    expect(riotIdSchema.parse("nightowl#NA1")).toBe("nightowl#NA1");
    expect(riotIdSchema.parse("  Hide on bush#KR1 ")).toBe("Hide on bush#KR1");
  });

  it("needs a #tag", () => {
    expect(message(riotIdSchema.safeParse("nightowl"))).toBe("Add your tag after the #, like nightowl#NA1.");
    expect(message(riotIdSchema.safeParse("nightowl#"))).toBe("Add your tag after the #, like nightowl#NA1.");
  });

  it("needs a name before the #", () => {
    expect(message(riotIdSchema.safeParse("#NA1"))).toBe("Add your name before the #, like nightowl#NA1.");
  });

  it("allows only one #", () => {
    expect(message(riotIdSchema.safeParse("night#owl#NA1"))).toMatch(/^Use one #/);
  });

  it("is required", () => {
    expect(message(riotIdSchema.safeParse("   "))).toBe("Add your Riot ID, like nightowl#NA1.");
  });
});

describe("chessComUsernameSchema", () => {
  it("strips a leading @ and surrounding spaces", () => {
    expect(chessComUsernameSchema.parse("@nightowl")).toBe("nightowl");
    expect(chessComUsernameSchema.parse("  nightowl ")).toBe("nightowl");
  });

  it("rejects spaces", () => {
    expect(message(chessComUsernameSchema.safeParse("night owl"))).toBe(
      "Chess.com usernames have no spaces. Check the spelling.",
    );
  });

  it("is required, even as a bare @", () => {
    expect(message(chessComUsernameSchema.safeParse("@"))).toBe("Add your Chess.com username, like nightowl.");
  });
});

describe("commandNameSchema", () => {
  it("drops a leading ! and surrounding spaces", () => {
    expect(commandNameSchema.parse(" !leaguerank ")).toBe("leaguerank");
    expect(commandNameSchema.parse("blitz_rating-2")).toBe("blitz_rating-2");
  });

  it("is required, even as a bare !", () => {
    expect(message(commandNameSchema.safeParse("!"))).toBe("Add a command name, like rank.");
  });

  it("rejects spaces and symbols the bots use", () => {
    for (const bad of ["league rank", "rank$(x)", "rank!"]) {
      expect(message(commandNameSchema.safeParse(bad))).toBe(
        "Use only letters, numbers, - and _ in the command name, with no spaces.",
      );
    }
  });

  it("caps the length at 25", () => {
    expect(commandNameSchema.safeParse("a".repeat(25)).success).toBe(true);
    expect(message(commandNameSchema.safeParse("a".repeat(26)))).toBe("Keep the command name to 25 characters or fewer.");
  });
});

describe("builderSchemas", () => {
  const lol = {
    game: "lol",
    player: "nightowl#NA1",
    scope: "NA",
    queue: "solo",
    bot: "nightbot",
    template: "{rank}",
    commandName: "rank",
  } as const;

  it("parses a complete League of Legends form", () => {
    expect(builderSchemas.lol.parse(lol)).toEqual(lol);
  });

  it("checks the scope against the game", () => {
    expect(builderSchemas.lol.safeParse({ ...lol, scope: "Rapid" }).success).toBe(false);
    for (const scope of ["NA", "EUW", "EUNE", "KR"]) {
      expect(builderSchemas.lol.safeParse({ ...lol, scope }).success).toBe(true);
    }
    expect(builderSchemas.lol.safeParse({ ...lol, scope: "JP" }).success).toBe(false);
    const chess = { ...lol, game: "chesscom", player: "@nightowl", scope: "Rapid", queue: "" } as const;
    expect(builderSchemas.chesscom.parse(chess)).toEqual({ ...chess, player: "nightowl" });
  });

  it("checks the queue against the game", () => {
    expect(builderSchemas.lol.safeParse({ ...lol, queue: "flex" }).success).toBe(true);
    for (const queue of ["", "Solo/Duo", "aram"]) {
      expect(builderSchemas.lol.safeParse({ ...lol, queue }).success).toBe(false);
    }
    // Chess.com has no queues, so whatever is left in the field doesn't matter.
    const chess = { ...lol, game: "chesscom", player: "nightowl", scope: "Rapid", queue: "" } as const;
    expect(builderSchemas.chesscom.safeParse(chess).success).toBe(true);
  });

  it("needs a message, but keeps it as written", () => {
    expect(builderSchemas.lol.safeParse({ ...lol, template: "  " }).success).toBe(false);
    expect(builderSchemas.lol.parse({ ...lol, template: " {rank} " }).template).toBe(" {rank} ");
  });
});
