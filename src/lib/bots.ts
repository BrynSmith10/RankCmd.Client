/* Chatbots supported at launch: Nightbot, StreamElements, Fossabot.
   Checked against each bot's docs on 2026-12-11:
   - Nightbot:       https://docs.nightbot.tv/commands/commands, https://docs.nightbot.tv/variables/urlfetch
   - StreamElements: https://docs.streamelements.com/chatbot/commands/default/command,
                     https://docs.streamelements.com/chatbot/variables/customapi
   - Fossabot:       https://fossabot.com/docs/commands/default/addcmd, https://fossabot.com/docs/variables/customapi
   Fossabot documents no response limit; 500 is Twitch's chat message limit. */

export type BotId = "nightbot" | "streamelements" | "fossabot";

/** What a bot's limit counts. StreamElements cuts the fetched reply at 400 bytes, not characters. */
export type LimitUnit = "characters" | "bytes";

export interface Bot {
  id: BotId;
  name: string;
  /** Longest reply the bot will post from the URL: Nightbot 400 characters, StreamElements 400 bytes,
   *  Fossabot 500 characters (Twitch's chat limit). */
  limit: number;
  /** What `limit` counts. */
  limitUnit: LimitUnit;
  /** How the bot fetches a URL, shown in code-sm. */
  syntax: string;
  /** The chat line that adds a !rank command fetching this URL. */
  build(url: string): string;
}

const utf8 = new TextEncoder();

/** Length of a reply in the bot's limit unit: UTF-8 bytes for StreamElements, characters otherwise. */
export function measure(bot: Bot, text: string): number {
  return bot.limitUnit === "bytes" ? utf8.encode(text).length : text.length;
}

export const NIGHTBOT: Bot = {
  id: "nightbot",
  name: "Nightbot",
  // urlfetch: "a URL that returns a body in plain text with less than 400 characters".
  limit: 400,
  limitUnit: "characters",
  syntax: "$(urlfetch URL)",
  build: (url) => `!commands add !rank $(urlfetch ${url})`,
};

export const STREAMELEMENTS: Bot = {
  id: "streamelements",
  name: "StreamElements",
  // customapi: "Responses are truncated to the first 400 bytes".
  limit: 400,
  limitUnit: "bytes",
  syntax: "$(customapi URL)",
  build: (url) => `!command add !rank $(customapi ${url})`,
};

export const FOSSABOT: Bot = {
  id: "fossabot",
  name: "Fossabot",
  limit: 500,
  limitUnit: "characters",
  syntax: "$(customapi URL)",
  // addcmd takes the name without "!": "!addcmd hello …" adds "!hello".
  build: (url) => `!addcmd rank $(customapi ${url})`,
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
