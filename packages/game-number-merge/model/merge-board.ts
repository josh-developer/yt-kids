import type { Direction } from "@repo/game-kit";

export const BOARD_SIZE = 4;
export const WIN_VALUE = 2048;

export interface Tile {
  /** Stable across moves, so the view can slide a tile rather than redraw it. */
  readonly id: number;
  readonly value: number;
  readonly row: number;
  readonly col: number;
  /** Spawned on the move that produced this board. */
  readonly isNew?: boolean;
  /** Doubled on the move that produced this board. */
  readonly isMerged?: boolean;
}

export interface MoveResult {
  readonly board: MergeBoard;
  readonly moved: boolean;
  readonly gained: number;
  /** Tiles absorbed by a merge, at the cell they slid into. */
  readonly absorbed: readonly Tile[];
}

export interface SavedBoard {
  tiles: { value: number; row: number; col: number }[];
  score: number;
  hasWon: boolean;
}

type Random = () => number;

const VECTORS: Record<Direction, { row: number; col: number }> = {
  up: { row: -1, col: 0 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
  right: { row: 0, col: 1 },
};

/**
 * An immutable number-merge board: slide every tile one way, equal neighbours
 * merge once per move, and a new tile appears after any move that changed
 * something. Framework-free so it is testable without a DOM.
 */
export class MergeBoard {
  private constructor(
    readonly tiles: readonly Tile[],
    readonly score: number,
    /** Set once a tile first reaches `WIN_VALUE`; play may continue after. */
    readonly hasWon: boolean,
    private readonly nextId: number,
  ) {}

  static start(random: Random = Math.random) {
    return new MergeBoard([], 0, false, 1).spawn(random).spawn(random);
  }

  static fromSaved(saved: unknown): MergeBoard | null {
    if (!isSavedBoard(saved)) {
      return null;
    }

    const seen = new Set<string>();
    const tiles: Tile[] = [];
    for (const [index, tile] of saved.tiles.entries()) {
      const cell = `${tile.row}:${tile.col}`;
      if (seen.has(cell)) {
        return null;
      }

      seen.add(cell);
      tiles.push({ id: index + 1, value: tile.value, row: tile.row, col: tile.col });
    }

    return new MergeBoard(tiles, saved.score, saved.hasWon, tiles.length + 1);
  }

  toSaved(): SavedBoard {
    return {
      tiles: this.tiles.map(({ value, row, col }) => ({ value, row, col })),
      score: this.score,
      hasWon: this.hasWon,
    };
  }

  get maxValue() {
    return this.tiles.reduce((max, tile) => Math.max(max, tile.value), 0);
  }

  tileAt(row: number, col: number) {
    return this.tiles.find((tile) => tile.row === row && tile.col === col);
  }

  emptyCells() {
    const cells: { row: number; col: number }[] = [];
    for (let row = 0; row < BOARD_SIZE; row += 1) {
      for (let col = 0; col < BOARD_SIZE; col += 1) {
        if (!this.tileAt(row, col)) {
          cells.push({ row, col });
        }
      }
    }
    return cells;
  }

  /** A 2 most of the time, now and then a 4, in a random empty cell. */
  spawn(random: Random = Math.random) {
    const cells = this.emptyCells();
    if (cells.length === 0) {
      return this;
    }

    const cell = cells[Math.floor(random() * cells.length)];
    const value = random() < 0.9 ? 2 : 4;
    const tile: Tile = { id: this.nextId, value, ...cell, isNew: true };

    return new MergeBoard(
      [...this.tiles, tile],
      this.score,
      this.hasWon,
      this.nextId + 1,
    );
  }

  canMove() {
    if (this.tiles.length < BOARD_SIZE * BOARD_SIZE) {
      return true;
    }

    return this.tiles.some((tile) => {
      const right = this.tileAt(tile.row, tile.col + 1);
      const below = this.tileAt(tile.row + 1, tile.col);
      return right?.value === tile.value || below?.value === tile.value;
    });
  }

  /** Slides without spawning; `moveAndSpawn` is what a player's move does. */
  move(direction: Direction): MoveResult {
    const vector = VECTORS[direction];
    const placed: Tile[] = [];
    const absorbed: Tile[] = [];
    let gained = 0;
    let moved = false;

    for (let line = 0; line < BOARD_SIZE; line += 1) {
      // Walk the line from the edge the tiles slide toward.
      const lineTiles = this.tiles
        .filter((tile) => (vector.col !== 0 ? tile.row : tile.col) === line)
        .sort((a, b) => {
          const along = vector.col !== 0 ? b.col - a.col : b.row - a.row;
          return (vector.col + vector.row > 0 ? along : -along);
        });

      const result: Tile[] = [];
      for (const tile of lineTiles) {
        const last = result.at(-1);
        if (last && last.value === tile.value && !last.isMerged) {
          const merged: Tile = { ...last, value: last.value * 2, isMerged: true };
          result[result.length - 1] = merged;
          absorbed.push({ ...tile, row: last.row, col: last.col, isNew: false });
          gained += merged.value;
          moved = true;
          continue;
        }

        const offset = result.length;
        const row =
          vector.col !== 0 ? line : vector.row > 0 ? BOARD_SIZE - 1 - offset : offset;
        const col =
          vector.row !== 0 ? line : vector.col > 0 ? BOARD_SIZE - 1 - offset : offset;
        if (row !== tile.row || col !== tile.col) {
          moved = true;
        }
        result.push({ id: tile.id, value: tile.value, row, col });
      }

      placed.push(...result);
    }

    if (!moved) {
      return { board: this, moved: false, gained: 0, absorbed: [] };
    }

    const maxValue = placed.reduce((max, tile) => Math.max(max, tile.value), 0);
    return {
      board: new MergeBoard(
        placed,
        this.score + gained,
        this.hasWon || maxValue >= WIN_VALUE,
        this.nextId,
      ),
      moved: true,
      gained,
      absorbed,
    };
  }

  moveAndSpawn(direction: Direction, random: Random = Math.random): MoveResult {
    const result = this.move(direction);
    return result.moved
      ? { ...result, board: result.board.spawn(random) }
      : result;
  }
}

function isSavedBoard(value: unknown): value is SavedBoard {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<SavedBoard>;
  return (
    typeof candidate.score === "number" &&
    candidate.score >= 0 &&
    typeof candidate.hasWon === "boolean" &&
    Array.isArray(candidate.tiles) &&
    candidate.tiles.length <= BOARD_SIZE * BOARD_SIZE &&
    candidate.tiles.every(
      (tile) =>
        typeof tile === "object" &&
        tile !== null &&
        isCell(tile.row) &&
        isCell(tile.col) &&
        Number.isInteger(tile.value) &&
        tile.value >= 2 &&
        (tile.value & (tile.value - 1)) === 0,
    )
  );
}

function isCell(value: unknown) {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) < BOARD_SIZE;
}
