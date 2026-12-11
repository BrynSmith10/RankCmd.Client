/* Games supported at launch: League of Legends and Chess.com.
   Each game names its own variables: League of Legends has ranks and LP, Chess.com has ratings per time control.
   scopeVar is the variable that holds the Region / Time control choice. */

export type GameId = "lol" | "chesscom";
export type PresetId = "straight" | "hype" | "humble";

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
  /** Variables this game supports, in chip order. */
  variables: readonly string[];
  /** Sample values for the preview, keyed by variable. */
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
  scopes: ["NA", "EUW", "EUNE", "KR", "BR", "OCE"],
  variables: ["player", "rank", "lp", "wins", "losses", "winrate", "region", "game"],
  sample: { rank: "Platinum II", lp: "63 LP", wins: "48", losses: "41", winrate: "54%" },
  presets: [
    { id: "straight", label: "Straight", template: "{player} is {rank} ({lp})" },
    { id: "hype", label: "Hype", template: "🔥 {rank} · {lp} · {winrate} win rate 🔥" },
    { id: "humble", label: "Humble", template: "Currently {rank} with {lp}. {wins}W {losses}L, we're working on it." },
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
  variables: ["player", "rating", "peak", "wins", "losses", "draws", "winrate", "mode", "game"],
  sample: { rating: "1,482", peak: "1,560", wins: "210", losses: "180", draws: "12", winrate: "52%" },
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

/** Player used in the preview and URL until the streamer enters their own. */
export function samplePlayer(game: GameRef): string {
  return asGame(game).placeholder;
}
