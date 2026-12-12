/* Chatbots supported at launch: Nightbot, StreamElements, Fossabot.
   Checked against each bot's docs on 2026-12-11:
   - Nightbot:       https://docs.nightbot.tv/commands/commands, https://docs.nightbot.tv/variables/urlfetch
   - StreamElements: https://docs.streamelements.com/chatbot/commands/default/command,
                     https://docs.streamelements.com/chatbot/variables/customapi
   - Fossabot:       https://fossabot.com/docs/commands/default/addcmd, https://fossabot.com/docs/variables/customapi

   The command is the streamer's message with one fetch per live value, e.g.
   "!commands add !rank nightowl is $(urlfetch …/chesscom/nightowl/blitz) in Blitz". None of the three docs say
   whether a command can hold more than one fetch: test a two-fetch message on each bot before launch.

   Each fetch returns one short value, so the bots' limits on a fetched reply (Nightbot 400 characters,
   StreamElements 400 bytes) no longer matter. What does is Twitch's 500-character chat line: the streamer
   pastes the whole add-command line, URLs included, into chat. */

export type BotId = "nightbot" | "streamelements" | "fossabot";

export interface Bot {
  id: BotId;
  name: string;
  /** Longest add-command line, in characters: Twitch's 500-character chat limit, for every bot. */
  limit: number;
  /** How the bot fetches a URL, shown in code-sm. */
  syntax: string;
  /** What starts the add-command line for a command name (no "!"): keyword("rank") is "!commands add !rank".
   *  Shown in volt-ink. Defaults to "rank". */
  keyword(name?: string): string;
  /** The bot variable that fetches a URL and puts its reply in the message. */
  fetch(url: string): string;
  /** The chat line that adds the command (default "rank") posting this message. */
  build(message: string, name?: string): string;
}

/** What viewers type when the streamer doesn't pick a name: !rank. */
export const DEFAULT_COMMAND_NAME = "rank";

/** Twitch drops anything past 500 characters in a chat line. */
const TWITCH_CHAT_LIMIT = 500;

export const NIGHTBOT: Bot = {
  id: "nightbot",
  name: "Nightbot",
  limit: TWITCH_CHAT_LIMIT,
  syntax: "$(urlfetch URL)",
  keyword: (name = DEFAULT_COMMAND_NAME) => `!commands add !${name}`,
  fetch: (url) => `$(urlfetch ${url})`,
  build: (message, name) => `${NIGHTBOT.keyword(name)} ${message}`,
};

export const STREAMELEMENTS: Bot = {
  id: "streamelements",
  name: "StreamElements",
  limit: TWITCH_CHAT_LIMIT,
  syntax: "$(customapi URL)",
  keyword: (name = DEFAULT_COMMAND_NAME) => `!command add !${name}`,
  fetch: (url) => `$(customapi ${url})`,
  build: (message, name) => `${STREAMELEMENTS.keyword(name)} ${message}`,
};

export const FOSSABOT: Bot = {
  id: "fossabot",
  name: "Fossabot",
  limit: TWITCH_CHAT_LIMIT,
  syntax: "$(customapi URL)",
  // addcmd takes the name without "!": "!addcmd hello …" adds "!hello".
  keyword: (name = DEFAULT_COMMAND_NAME) => `!addcmd ${name}`,
  fetch: (url) => `$(customapi ${url})`,
  build: (message, name) => `${FOSSABOT.keyword(name)} ${message}`,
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
