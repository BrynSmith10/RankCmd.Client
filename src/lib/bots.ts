/* Chatbots supported at launch: Nightbot, StreamElements, Fossabot.
   TODO before shipping: the add-command syntaxes and character limits were written from memory.
   Check each against the bot's current docs (see CLAUDE.md, "Open items"). */

export type BotId = "nightbot" | "streamelements" | "fossabot";

export interface Bot {
  id: BotId;
  name: string;
  /** Characters the bot will post: Nightbot 400, StreamElements and Fossabot 500. */
  limit: number;
  /** How the bot fetches a URL, shown in code-sm. */
  syntax: string;
  /** The chat line that adds a !rank command fetching this URL. */
  build(url: string): string;
}

export const NIGHTBOT: Bot = {
  id: "nightbot",
  name: "Nightbot",
  limit: 400,
  syntax: "$(urlfetch URL)",
  build: (url) => `!commands add !rank $(urlfetch ${url})`,
};

export const STREAMELEMENTS: Bot = {
  id: "streamelements",
  name: "StreamElements",
  limit: 500,
  syntax: "${customapi.URL}",
  build: (url) => `!cmd add rank \${customapi.${url}}`,
};

export const FOSSABOT: Bot = {
  id: "fossabot",
  name: "Fossabot",
  limit: 500,
  syntax: "$(customapi URL)",
  build: (url) => `!addcmd !rank $(customapi ${url})`,
};

export const BOTS: readonly Bot[] = [NIGHTBOT, STREAMELEMENTS, FOSSABOT];

/** The bot with this id, or the first bot if there is none. */
export function findBot(id: string): Bot {
  return BOTS.find((b) => b.id === id) ?? BOTS[0];
}

/** Accepts a bot or its id. */
export type BotRef = Bot | BotId;

export function asBot(bot: BotRef): Bot {
  return typeof bot === "string" ? findBot(bot) : bot;
}
