import type { GameStorage } from "./types";

const KEY_PREFIX = "kidtube-games-v1";

/**
 * One game's slice of storage: every key it writes is namespaced under its own
 * id, so games never collide with each other or with the video library.
 */
export class GameStore {
  constructor(
    private readonly storage: GameStorage,
    private readonly gameId: string,
  ) {}

  private key(name: string) {
    return `${KEY_PREFIX}:${this.gameId}:${name}`;
  }

  readJson<T>(name: string, isValid: (value: unknown) => value is T): T | null {
    const raw = this.storage.read(this.key(name));
    if (raw === null) {
      return null;
    }

    try {
      const value: unknown = JSON.parse(raw);
      return isValid(value) ? value : null;
    } catch {
      return null;
    }
  }

  writeJson(name: string, value: unknown) {
    this.storage.write(this.key(name), JSON.stringify(value));
  }

  remove(name: string) {
    this.storage.remove(this.key(name));
  }

  /** The best score so far; 0 when nothing was stored or it is unreadable. */
  readBest() {
    return this.readJson("best", isNonNegativeNumber) ?? 0;
  }

  /** Stores `score` if it beats the best so far; returns the best after. */
  submitScore(score: number) {
    const best = this.readBest();
    if (score <= best) {
      return best;
    }

    this.writeJson("best", score);
    return score;
  }
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}
