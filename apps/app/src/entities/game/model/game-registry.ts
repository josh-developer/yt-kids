import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { BaseGameLabels, GameProps } from "@repo/game-kit";
import type { Messages } from "@repo/messages";
import { GAMES, type GameId } from "@/shared/config/games";

type GamesMessages = Messages["Games"];
type GameModule<Labels extends BaseGameLabels> = {
  default: ComponentType<GameProps<Labels>>;
};

export interface GameEntry {
  id: GameId;
  emoji: string;
  /** Card colour on the games list. */
  accent: string;
  /** Youngest age the game suits, shown on its card as "1+". */
  minAge: number;
  /**
   * "immersive" games fill the whole screen with no header — for the
   * youngest players — and keep just a small back button in the corner.
   */
  layout: "framed" | "immersive";
  labels: (messages: GamesMessages) => BaseGameLabels;
  /** Starts downloading the game's chunk; safe to call repeatedly. */
  preload: () => Promise<unknown>;
  Component: LazyExoticComponent<ComponentType<GameProps>>;
}

/**
 * Ties a game package to its catalog copy. The generic makes TypeScript check
 * that the catalog's `Games.<key>` has every label that game asks for.
 */
function defineGame<Labels extends BaseGameLabels>(entry: {
  id: GameId;
  emoji: string;
  accent: string;
  minAge: number;
  layout?: GameEntry["layout"];
  labels: (messages: GamesMessages) => Labels;
  load: () => Promise<GameModule<Labels>>;
}): GameEntry {
  let pending: Promise<GameModule<Labels>> | null = null;
  const load = () => {
    pending ??= entry.load().catch((error: unknown) => {
      // Forget a failed download so "try again" really retries.
      pending = null;
      throw error;
    });
    return pending;
  };

  return {
    id: entry.id,
    emoji: entry.emoji,
    accent: entry.accent,
    minAge: entry.minAge,
    layout: entry.layout ?? "framed",
    labels: entry.labels,
    preload: load,
    // Each package is a separate chunk: nothing of a game is downloaded until
    // it is opened (or its card is pointed at).
    Component: lazy(load) as unknown as LazyExoticComponent<
      ComponentType<GameProps>
    >,
  };
}

const REGISTRY = {
  "number-merge": defineGame({
    id: "number-merge",
    emoji: "🔢",
    accent: "#ffb35c",
    minAge: 6,
    labels: (messages) => messages[GAMES["number-merge"].messageKey],
    load: () => import("@repo/game-number-merge"),
  }),
  "catch-the-moon": defineGame({
    id: "catch-the-moon",
    emoji: "🌙",
    accent: "#7b8cff",
    minAge: 1,
    layout: "immersive",
    labels: (messages) => messages[GAMES["catch-the-moon"].messageKey],
    load: () => import("@repo/game-catch-the-moon"),
  }),
  "memory-match": defineGame({
    id: "memory-match",
    emoji: "🃏",
    accent: "#ff6f91",
    minAge: 3,
    labels: (messages) => messages[GAMES["memory-match"].messageKey],
    load: () => import("@repo/game-memory-match"),
  }),
  "balloon-pop": defineGame({
    id: "balloon-pop",
    emoji: "🎈",
    accent: "#4aa3ff",
    minAge: 1,
    layout: "immersive",
    labels: (messages) => messages[GAMES["balloon-pop"].messageKey],
    load: () => import("@repo/game-balloon-pop"),
  }),
  "how-many": defineGame({
    id: "how-many",
    emoji: "🐥",
    accent: "#3ec98b",
    minAge: 2,
    layout: "immersive",
    labels: (messages) => messages[GAMES["how-many"].messageKey],
    load: () => import("@repo/game-how-many"),
  }),
  "pop-number": defineGame({
    id: "pop-number",
    emoji: "🔢",
    accent: "#ff73b9",
    minAge: 2,
    layout: "immersive",
    labels: (messages) => messages[GAMES["pop-number"].messageKey],
    load: () => import("@repo/game-pop-number"),
  }),
} satisfies Record<GameId, GameEntry>;

export const GAME_LIST: readonly GameEntry[] = Object.values(REGISTRY);

export function findGame(id: GameId): GameEntry {
  return REGISTRY[id];
}
