import { asBot, type BotRef } from "./bots";
import { asGame, samplePlayer, type GameRef } from "./games";

/** Placeholder until the real API is live. Override with VITE_API_BASE. */
export const PLACEHOLDER_API_BASE = "https://api.rankcommand.example/v1";

/** The API base URL from VITE_API_BASE (trailing slashes removed), or the placeholder. */
export function apiBase(): string {
  const fromEnv = import.meta.env.VITE_API_BASE?.trim();
  return (fromEnv || PLACEHOLDER_API_BASE).replace(/\/+$/, "");
}

const VARIABLE = /\{(\w+)\}/g;

/** Variables in the template that the game doesn't have, e.g. ["lp"] after switching to Chess.com. */
export function unknownVariables(template: string | undefined, game: GameRef): string[] {
  const g = asGame(game);
  const out: string[] = [];
  for (const [, name] of String(template ?? "").matchAll(VARIABLE)) {
    if (!g.variables.includes(name) && !out.includes(name)) out.push(name);
  }
  return out;
}

/** When the game changes: a preset becomes the same preset for the new game; anything else is kept as written. */
export function carryTemplate(template: string, fromGame: GameRef, toGame: GameRef): string {
  const from = asGame(fromGame);
  const to = asGame(toGame);
  const hit = from.presets.find((p) => p.template === template);
  if (!hit) return template;
  return (to.presets.find((p) => p.id === hit.id) ?? to.presets[0]).template;
}

/** The message as the bot will post it, filled with the game's sample data.
 *  Variables the game doesn't have are left as written. */
export function renderTemplate(template: string | undefined, game: GameRef, scope?: string, player?: string): string {
  const g = asGame(game);
  const values: Record<string, string> = {
    ...g.sample,
    player: player || samplePlayer(g),
    game: g.name,
    [g.scopeVar]: scope || g.scopes[0],
  };
  return String(template ?? "").replace(VARIABLE, (match, name: string) =>
    g.variables.includes(name) && Object.hasOwn(values, name) ? values[name] : match,
  );
}

/** encodeURIComponent, plus ! ' ( ) *, which it leaves alone. The URL sits inside the bot's
 *  $(urlfetch …) / $(customapi …), so a bare ")" from a message like "{rank} ({lp})" would end it early. */
function encodePart(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

/** The path both API endpoints share: {game}/{scope}/{player}, with the scope lowercase and each part encoded. */
export function playerPath(game: GameRef, scope: string | undefined, player: string | undefined): string {
  const g = asGame(game);
  const scopePart = encodePart((scope || g.scopes[0]).toLowerCase());
  const playerPart = encodePart(player || samplePlayer(g));
  return `${g.id}/${scopePart}/${playerPart}`;
}

/** The API URL the bot fetches: {base}/{game}/{scope}/{player}?msg={template}. */
export function buildUrl(game: GameRef, scope: string | undefined, player: string | undefined, template: string | undefined): string {
  return `${apiBase()}/${playerPath(game, scope, player)}?msg=${encodePart(template ?? "")}`;
}

export interface BuildCommandOptions {
  game: GameRef;
  bot: BotRef;
  scope?: string;
  player?: string;
  template?: string;
}

/** Splits a built command into the bot keyword ("!commands add !rank", "!command add !rank", "!addcmd rank")
 *  and the rest (" $(urlfetch …)"), so the keyword can be shown in volt-ink. No keyword: head is "". */
export function splitCommand(command: string): { head: string; tail: string } {
  const match = /^(![^\s]+(?:\s+[^\s$({]+)*)\s/.exec(command);
  const head = match ? match[1] : "";
  return { head, tail: command.slice(head.length) };
}

/** The one line the streamer pastes into chat to add !rank. */
export function buildCommand({ game, bot, scope, player, template }: BuildCommandOptions): string {
  return asBot(bot).build(buildUrl(game, scope, player, template));
}
