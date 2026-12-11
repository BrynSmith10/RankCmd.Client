// Rank Command reference components. window.RankCommand in previews; port each to a shadcn/ui component with the same props.
import type { ReactNode, KeyboardEventHandler, Ref } from "react";

export interface Preset { id: "straight" | "hype" | "humble" | string; label: string; template: string }

export interface Game {
  id: "lol" | "chesscom" | string;
  name: string;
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
  scopes: string[];
  /** Variables this game supports, in chip order. League of Legends: player, rank, lp, wins, losses, winrate, region, game.
   *  Chess.com: player, rating, peak, wins, losses, draws, winrate, mode, game. */
  variables: string[];
  /** Sample values for the preview, keyed by variable. */
  sample: Record<string, string>;
  presets: Preset[];
}

export interface Bot {
  id: "nightbot" | "streamelements" | "fossabot" | string;
  name: string;
  /** Characters the bot will post: Nightbot 400, StreamElements and Fossabot 500. */
  limit: number;
  /** How the bot fetches a URL, shown in code-sm. */
  syntax: string;
  build(url: string): string;
}

export interface WordmarkProps {
  /** The bang square alone (favicon, mobile header). */
  compact?: boolean;
  size?: "md" | "lg";
}

export interface ButtonProps {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  icon?: "copy" | "check" | "reset" | "spark" | "plus" | "search";
  loading?: boolean;
  disabled?: boolean;
  block?: boolean;
  onClick?: () => void;
  children: ReactNode;
}

export interface TextFieldProps {
  label: string;
  value: string;
  onChange(value: string): void;
  placeholder?: string;
  /** Helper text under the field, in caption. */
  hint?: string;
  /** Replaces the hint and marks the field invalid. */
  error?: string;
  mono?: boolean;
}

export interface SegmentedControlProps {
  label?: string;
  "aria-label"?: string;
  options: Array<string | { value: string; label: string }>;
  value: string;
  onChange(value: string): void;
}

export interface StepCardProps {
  step: number;
  title: string;
  /** Overline text after "//": "Game", "Player", "Chatbot", "Message". */
  kicker?: string;
  description?: string;
  status?: "idle" | "active" | "done";
  children: ReactNode;
}

export interface GameTileProps {
  game: Game;
  selected?: boolean;
  onSelect?: () => void;
  /** Override for the mono line under the name. Defaults to game.meta. */
  meta?: string;
  tabIndex?: number;
  onKeyDown?: KeyboardEventHandler;
  buttonRef?: Ref<HTMLButtonElement>;
}

export interface BotOptionProps {
  bot: Bot;
  selected?: boolean;
  onSelect?: () => void;
  tabIndex?: number;
  onKeyDown?: KeyboardEventHandler;
  buttonRef?: Ref<HTMLButtonElement>;
}

export interface VariableChipProps {
  /** Variable name without braces: "rank". */
  name: string;
  /** Called with "{rank}". Omit for a static, non-interactive chip. */
  onInsert?: (token: string) => void;
}

export interface TemplateEditorProps {
  value: string;
  onChange(value: string): void;
  /** The selected bot's character limit. */
  limit: number;
  /** Length of the message as the bot will post it (variables filled), which is what the limit counts. */
  renderedLength?: number;
  label?: string;
  variables?: string[];
  /** Defaults to the first game's. Pass the selected game's variables and presets. */
  presets?: Preset[];
  onReset?: () => void;
}

export interface NoticeProps {
  tone?: "info" | "success" | "warning" | "danger";
  /** One or two words, said in the tone: "Player found", "Not found". */
  title: string;
  children?: ReactNode;
}

export interface ChatPreviewProps {
  botName: string;
  /** The message as the bot will post it, with sample data. */
  reply: string;
  trigger?: string;
  viewer?: string;
  loading?: boolean;
}

export interface CommandOutputProps {
  command: string;
  botName?: string;
  disabled?: boolean;
  /** Caption shown while disabled: what's missing. */
  missing?: string;
  onCopy?: (command: string) => void;
}
