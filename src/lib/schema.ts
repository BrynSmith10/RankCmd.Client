/* One zod schema per game for the builder form. The player rule is what differs: a Riot ID needs a #tag,
   a Chess.com username has no spaces (and a leading @ is dropped). Messages say what's wrong and how to fix it. */

import { z } from "zod";

import { BOTS, type BotId } from "./bots";
import { CHESS_COM, GAMES, LEAGUE_OF_LEGENDS, type Game, type GameId } from "./games";

/** The builder's form values, as typed. */
export interface BuilderValues {
  game: GameId;
  player: string;
  scope: string;
  /** League of Legends: the ranked queue's id ("solo", "flex"). "" for Chess.com, which has none. */
  queue: string;
  bot: BotId;
  template: string;
  /** What viewers type, without the "!". */
  commandName: string;
}

/** Riot ID: "name#tag", both parts present, one #. Surrounding spaces are trimmed; spaces inside the name are allowed. */
export const riotIdSchema = z
  .string()
  .trim()
  .superRefine((value, ctx) => {
    const example = LEAGUE_OF_LEGENDS.placeholder;
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    if (!value) return fail(`Add your Riot ID, like ${example}.`);
    const parts = value.split("#");
    if (parts.length > 2) return fail(`Use one #, between your name and your tag, like ${example}.`);
    const [name, tag = ""] = parts;
    if (!name.trim()) return fail(`Add your name before the #, like ${example}.`);
    if (!tag.trim()) return fail(`Add your tag after the #, like ${example}.`);
  });

/** Chess.com username: trimmed, a leading @ dropped, no spaces. */
export const chessComUsernameSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/^@/, ""))
  .pipe(
    z
      .string()
      .min(1, `Add your Chess.com username, like ${CHESS_COM.placeholder}.`)
      .regex(/^\S+$/, "Chess.com usernames have no spaces. Check the spelling."),
  );

/** Longest command name we accept. Plenty for "!leaguerank" or "!blitzrating", short enough to type in chat. */
export const COMMAND_NAME_MAX = 25;

/** The command viewers type: trimmed, a leading ! dropped, then letters, numbers, - and _ only. Spaces would end
 *  the name in the add-command line, and symbols like $ ( ) could clash with the bot's own syntax. */
export const commandNameSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/^!+/, ""))
  .pipe(
    z
      .string()
      .min(1, "Add a command name, like rank.")
      .max(COMMAND_NAME_MAX, `Keep the command name to ${COMMAND_NAME_MAX} characters or fewer.`)
      .regex(/^[A-Za-z0-9_-]+$/, "Use only letters, numbers, - and _ in the command name, with no spaces."),
  );

const PLAYER: Record<GameId, z.ZodType<string, string>> = {
  lol: riotIdSchema,
  chesscom: chessComUsernameSchema,
};

/** The player rule for one game. */
export function playerSchema(game: Game): z.ZodType<string, string> {
  return PLAYER[game.id];
}

const BOT_IDS = BOTS.map((b) => b.id) as [BotId, ...BotId[]];

function gameSchema(game: Game) {
  return z.object({
    game: z.literal(game.id),
    player: playerSchema(game),
    scope: z.string().refine((s) => game.scopes.includes(s), `Pick a ${game.scopeLabel.toLowerCase()}.`),
    queue: z.string().refine((q) => game.queues.length === 0 || game.queues.some((x) => x.id === q), "Pick a queue."),
    bot: z.enum(BOT_IDS),
    // Kept as written: spaces are part of the message. It only has to say something.
    template: z.string().refine((t) => t.trim().length > 0, "Write a message to get your command."),
    commandName: commandNameSchema,
  });
}

export type BuilderSchema = ReturnType<typeof gameSchema>;
/** Parsed values: the player normalized (trimmed, no leading @). */
export type BuilderOutput = z.output<BuilderSchema>;

/** One schema per game, keyed by game id. */
export const builderSchemas = Object.fromEntries(GAMES.map((g) => [g.id, gameSchema(g)])) as Record<GameId, BuilderSchema>;
