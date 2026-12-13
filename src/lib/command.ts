import { asBot, type BotRef } from "./bots";
import { asGame, findQueue, samplePlayer, type GameRef } from "./games";

/** The production API. Override with VITE_API_BASE. */
export const DEFAULT_API_BASE = "https://api.rankcmd.com/v1";

/** The API base URL from VITE_API_BASE (trailing slashes removed), or the production API. */
export function apiBase(): string {
  const fromEnv = import.meta.env.VITE_API_BASE?.trim();
  return (fromEnv || DEFAULT_API_BASE).replace(/\/+$/, "");
}

const VARIABLE = /\{(\w+)\}/g;

/** Variables in the template that the game doesn't have, e.g. ["rank"] after switching to Chess.com. */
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

/** A chat line has no line breaks, so each break (and the spaces around it) becomes one space. */
function oneLine(text: string): string {
  return text.replace(/[^\S\n]*\n\s*/g, " ");
}

/** Values the site writes into the command itself: {player}, the scope variable and {game}. */
function fixedValues(game: GameRef, scope?: string, player?: string): Record<string, string> {
  const g = asGame(game);
  return { player: player || samplePlayer(g), game: g.name, [g.scopeVar]: scope || g.scopes[0] };
}

/** Whether the API fills this variable when the command runs ({rank}, {rating}, {peak}). */
export function isLive(game: GameRef, name: string): boolean {
  return Object.hasOwn(asGame(game).live, name);
}

/** Live variables the template uses, in order of first use: ["rating", "peak"]. */
export function liveVariablesIn(template: string | undefined, game: GameRef): string[] {
  const g = asGame(game);
  const out: string[] = [];
  for (const [, name] of String(template ?? "").matchAll(VARIABLE)) {
    if (g.variables.includes(name) && isLive(g, name) && !out.includes(name)) out.push(name);
  }
  return out;
}

/** The message as the bot will post it. Each live value comes from `live` (the player's real numbers, once
 *  checked) or else the game's sample data. Variables the game doesn't have are left as written. */
export function renderTemplate(
  template: string | undefined,
  game: GameRef,
  scope?: string,
  player?: string,
  live: Readonly<Record<string, string>> = {},
): string {
  const g = asGame(game);
  const values: Record<string, string> = { ...g.sample, ...live, ...fixedValues(g, scope, player) };
  return oneLine(String(template ?? "")).replace(VARIABLE, (match, name: string) =>
    g.variables.includes(name) && Object.hasOwn(values, name) ? values[name] : match,
  );
}

/** encodeURIComponent, plus ! ' ( ) *, which it leaves alone. The URL sits inside the bot's
 *  $(urlfetch …) / $(customapi …), so a bare ")" in a player name would end it early. */
export function encodePart(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

/** "Hide on bush#KR1" is gameName "Hide on bush", tagLine "KR1". The form has already checked there's one #. */
export function splitRiotId(riotId: string): { gameName: string; tagLine: string } {
  const at = riotId.indexOf("#");
  if (at < 0) return { gameName: riotId.trim(), tagLine: "" };
  return { gameName: riotId.slice(0, at).trim(), tagLine: riotId.slice(at + 1).trim() };
}

/** The path of a player's value, with the scope lowercase and each part encoded:
 *  - League of Legends: lol/{region}/{gameName}/{tagLine}/{queue}, the Riot ID split at the #. An unknown or missing
 *    queue is the first one, "solo".
 *  - Chess.com: chesscom/{username}/{timeControl}. It has no queue. */
export function playerPath(game: GameRef, scope: string | undefined, player: string | undefined, queue?: string): string {
  const g = asGame(game);
  const scopePart = encodePart((scope || g.scopes[0]).toLowerCase());
  const name = player || samplePlayer(g);
  if (g.id === "lol") {
    const { gameName, tagLine } = splitRiotId(name);
    return `lol/${scopePart}/${encodePart(gameName)}/${encodePart(tagLine)}/${findQueue(g, queue)?.id}`;
  }
  return `${g.id}/${encodePart(name)}/${scopePart}`;
}

/** The URL that returns one live value as plain text: {base}/{playerPath}, plus "?peak=true" for {peak}.
 *  Throws for a variable that isn't live. */
export function valueUrl(
  game: GameRef,
  scope: string | undefined,
  player: string | undefined,
  variable: string,
  queue?: string,
): string {
  const g = asGame(game);
  if (!isLive(g, variable)) throw new Error(`{${variable}} isn't a live ${g.name} variable.`);
  return `${apiBase()}/${playerPath(g, scope, player, queue)}${g.live[variable]}`;
}

export interface BuildCommandOptions {
  game: GameRef;
  bot: BotRef;
  scope?: string;
  /** League of Legends: the ranked queue's id, "solo" or "flex". Defaults to the first. */
  queue?: string;
  /** The player the URLs look up. */
  player?: string;
  /** How {player} reads in chat, e.g. the canonical "NightOwl#NA1" from "Check player". Defaults to `player`. */
  playerName?: string;
  template?: string;
  /** What viewers type, without the "!": "leaguerank". Defaults to "rank". */
  commandName?: string;
}

/** The message the bot stores: {player}, the scope variable and {game} written in now, and each live variable
 *  swapped for the bot's fetch of its URL. Variables the game doesn't have are left as written. */
export function buildMessage({ game, bot, scope, queue, player, playerName, template }: BuildCommandOptions): string {
  const g = asGame(game);
  const b = asBot(bot);
  const fixed = fixedValues(g, scope, playerName || player);
  return oneLine(String(template ?? "")).replace(VARIABLE, (match, name: string) => {
    if (!g.variables.includes(name)) return match;
    if (isLive(g, name)) return b.fetch(valueUrl(g, scope, player, name, queue));
    return Object.hasOwn(fixed, name) ? fixed[name] : match;
  });
}

/** The one line the streamer pastes into chat to add the command (!rank unless they named it). */
export function buildCommand(options: BuildCommandOptions): string {
  return asBot(options.bot).build(buildMessage(options), options.commandName || undefined);
}

/** Splits a built command into the bot keyword ("!commands add !rank") and the rest, so the keyword can be shown
 *  in volt-ink. No keyword: head is "". */
export function splitCommand(command: string, keyword: string): { head: string; tail: string } {
  const head = keyword && (command === keyword || command.startsWith(`${keyword} `)) ? keyword : "";
  return { head, tail: command.slice(head.length) };
}
