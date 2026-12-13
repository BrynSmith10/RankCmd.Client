/* Games supported at launch: League of Legends and Chess.com.
   Each game names its own variables: League of Legends has a rank (with LP), Chess.com has ratings per time control.
   Live variables are fetched by the bot from the API each time the command runs, one URL each. The others
   ({player}, the scope variable, {game}) are written into the command by the site.
   scopeVar is the variable that holds the Region / Time control choice. */

export type GameId = "lol" | "chesscom";
export type PresetId = "straight" | "hype" | "humble";

/** A League of Legends ranked queue. `id` is what the API takes in the URL. */
export interface Queue {
  id: string;
  label: string;
}

export interface Preset {
  id: PresetId;
  label: string;
  template: string;
}

export interface Game {
  id: GameId;
  name: string;
  /** Who the API gets the numbers from, for errors: "We couldn't reach Riot." */
  provider: string;
  /** Short monogram shown until a cleared logo exists: "LoL", "CC". */
  mono: string;
  /** Mono line under the name on the tile: "Riot ID · Rank · LP". */
  meta: string;
  /** Field label for the player: "Riot ID" or "Chess.com username". */
  idLabel: string;
  placeholder: string;
  idHint: string;
  /** Riot IDs need a #tag; Chess.com usernames don't. */
  riotId: boolean;
  /** "Region" (League of Legends) or "Time control" (Chess.com). */
  scopeLabel: string;
  /** The variable that holds the scope choice: "region" or "mode". */
  scopeVar: string;
  scopes: readonly string[];
  /** Ranked queues the rank can come from, picked next to the region; the first is the default. Empty for a game
   *  without queues (Chess.com). */
  queues: readonly Queue[];
  /** Variables this game supports, in chip order. */
  variables: readonly string[];
  /** Variables the API fills each time the command runs, keyed by variable, with what goes after
   *  the player path (playerPath in command.ts) in the URL that returns that value ("" for the base URL, "?peak=true" for the peak). */
  live: Readonly<Record<string, string>>;
  /** Sample values for the live variables in the preview. */
  sample: Readonly<Record<string, string>>;
  presets: readonly Preset[];
}

export const LEAGUE_OF_LEGENDS: Game = {
  id: "lol",
  name: "League of Legends",
  provider: "Riot",
  mono: "LoL",
  meta: "Riot ID · Rank · LP",
  idLabel: "Riot ID",
  placeholder: "nightowl#NA1",
  idHint: "Name and tag, with the # in between.",
  riotId: true,
  scopeLabel: "Region",
  scopeVar: "region",
  // The API takes these lowercased: na, euw, eune, kr.
  scopes: ["NA", "EUW", "EUNE", "KR"],
  queues: [
    { id: "solo", label: "Solo/Duo" },
    { id: "flex", label: "Flex" },
  ],
  variables: ["player", "rank", "region", "game"],
  // One URL returns tier, division and LP together: "Platinum II 63 LP".
  live: { rank: "" },
  sample: { rank: "Platinum II 63 LP" },
  presets: [
    { id: "straight", label: "Straight", template: "{player} is {rank}" },
    { id: "hype", label: "Hype", template: "🔥 {rank} 🔥" },
    { id: "humble", label: "Humble", template: "Currently {rank}. We're working on it." },
  ],
};

export const CHESS_COM: Game = {
  id: "chesscom",
  name: "Chess.com",
  provider: "Chess.com",
  mono: "CC",
  meta: "Username · Rating",
  idLabel: "Chess.com username",
  placeholder: "nightowl",
  idHint: "As it appears in your profile link, chess.com/member/…",
  riotId: false,
  scopeLabel: "Time control",
  scopeVar: "mode",
  scopes: ["Rapid", "Blitz", "Bullet", "Daily"],
  queues: [],
  variables: ["player", "rating", "peak", "mode", "game"],
  live: { rating: "", peak: "?peak=true" },
  sample: { rating: "1482", peak: "1560" },
  presets: [
    { id: "straight", label: "Straight", template: "{player} is {rating} in {mode}" },
    { id: "hype", label: "Hype", template: "♟️ {mode} {rating} · peak {peak} ♟️" },
    { id: "humble", label: "Humble", template: "{rating} in {mode}. Peak was {peak}, we don't talk about it." },
  ],
};

export const GAMES: readonly Game[] = [LEAGUE_OF_LEGENDS, CHESS_COM];

/** The game with this id, or the first game if there is none. */
export function findGame(id: string): Game {
  return GAMES.find((g) => g.id === id) ?? GAMES[0];
}

/** Accepts a game or its id. */
export type GameRef = Game | GameId;

export function asGame(game: GameRef | undefined): Game {
  if (game === undefined) return GAMES[0];
  return typeof game === "string" ? findGame(game) : game;
}

/** The game's queue with this id, or its first queue. Undefined for a game without queues. */
export function findQueue(game: GameRef, id: string | undefined): Queue | undefined {
  const g = asGame(game);
  return g.queues.find((q) => q.id === id) ?? g.queues[0];
}

/** Player used in the preview and URL until the streamer enters their own. */
export function samplePlayer(game: GameRef): string {
  return asGame(game).placeholder;
}
