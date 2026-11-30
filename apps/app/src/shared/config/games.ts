/**
 * The games the app ships, by URL id, with the message-catalog key holding
 * each one's copy (`Games.<messageKey>`).
 *
 * Deliberately just data: the server routes validate ids and title pages from
 * this without pulling any game code into the server bundle. The lazy loaders
 * live in `@/pages/games`.
 */
export const GAMES = {
  "number-merge": { messageKey: "numberMerge" },
  "catch-the-moon": { messageKey: "catchTheMoon" },
  "memory-match": { messageKey: "memoryMatch" },
  "balloon-pop": { messageKey: "balloonPop" },
  "how-many": { messageKey: "howMany" },
  "pop-number": { messageKey: "popNumber" },
} as const;

export type GameId = keyof typeof GAMES;

export const GAME_IDS = Object.keys(GAMES) as GameId[];

export function isGameId(value: string): value is GameId {
  return Object.hasOwn(GAMES, value);
}
