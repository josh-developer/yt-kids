/**
 * The contract between the app and a game package.
 *
 * A game is a React component that is the default export of its package, so
 * the app can `React.lazy(() => import("@repo/game-…"))` it and nothing of the
 * game ships until a child opens it. The app owns translation and storage and
 * hands both in: a game package never imports next-intl or touches
 * `localStorage` itself.
 */

/** Structurally the app's `KeyValueStore`, so the app passes its own store. */
export interface GameStorage {
  read(key: string): string | null;
  write(key: string, value: string): void;
  remove(key: string): void;
}

/** Every game's labels carry at least the copy the games list shows. */
export interface BaseGameLabels {
  title: string;
  description: string;
}

export interface GameProps<Labels extends BaseGameLabels = BaseGameLabels> {
  labels: Labels;
  storage: GameStorage;
}

export type Direction = "up" | "down" | "left" | "right";
