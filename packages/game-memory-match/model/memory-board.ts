/**
 * Memory match: flip two cards, keep them if they match. Immutable, so each
 * flip yields a new board the view can render, and framework-free so it is
 * testable without a DOM.
 */

export type Size = "easy" | "medium" | "hard";

export const SIZES: Record<Size, { columns: number; rows: number }> = {
  easy: { columns: 3, rows: 2 },
  medium: { columns: 4, rows: 3 },
  hard: { columns: 4, rows: 4 },
};

export const FACES = [
  "🐶", "🐱", "🐰", "🦊", "🐻", "🐼",
  "🐸", "🐵", "🦁", "🐯", "🐷", "🐮",
] as const;

export interface Card {
  readonly id: number;
  readonly face: string;
  readonly isMatched: boolean;
}

export type FlipOutcome = "ignored" | "first" | "match" | "mismatch";

type Random = () => number;

export class MemoryBoard {
  private constructor(
    readonly size: Size,
    readonly cards: readonly Card[],
    /** Indexes of face-up cards that are not matched yet: 0, 1 or 2. */
    readonly open: readonly number[],
    /** One move = one pair of cards turned over. */
    readonly moves: number,
  ) {}

  static deal(size: Size, random: Random = Math.random) {
    const { columns, rows } = SIZES[size];
    const pairs = (columns * rows) / 2;
    const faces = shuffle([...FACES], random).slice(0, pairs);
    const cards = shuffle([...faces, ...faces], random).map((face, id) => ({
      id,
      face,
      isMatched: false,
    }));
    return new MemoryBoard(size, cards, [], 0);
  }

  get isComplete() {
    return this.cards.every((card) => card.isMatched);
  }

  isFaceUp(index: number) {
    return this.cards[index].isMatched || this.open.includes(index);
  }

  /**
   * Turns a card over. With a mismatched pair still showing, the next tap
   * turns that pair back down and flips the new card in one go, so a quick
   * child never has to wait for the cards to hide.
   */
  flip(index: number): { board: MemoryBoard; outcome: FlipOutcome } {
    const card = this.cards[index];
    if (!card || card.isMatched || this.open.includes(index)) {
      return { board: this, outcome: "ignored" };
    }

    const open = this.open.length === 2 ? [] : this.open;
    if (open.length === 0) {
      return {
        board: new MemoryBoard(this.size, this.cards, [index], this.moves),
        outcome: "first",
      };
    }

    const first = open[0];
    const moves = this.moves + 1;
    if (this.cards[first].face === card.face) {
      const cards = this.cards.map((each, at) =>
        at === first || at === index ? { ...each, isMatched: true } : each,
      );
      return {
        board: new MemoryBoard(this.size, cards, [], moves),
        outcome: "match",
      };
    }

    return {
      board: new MemoryBoard(this.size, this.cards, [first, index], moves),
      outcome: "mismatch",
    };
  }

  /** Turns a showing mismatched pair back down. */
  hideMismatch() {
    return this.open.length === 2
      ? new MemoryBoard(this.size, this.cards, [], this.moves)
      : this;
  }
}

function shuffle<T>(items: T[], random: Random) {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [items[index], items[swap]] = [items[swap], items[index]];
  }
  return items;
}
