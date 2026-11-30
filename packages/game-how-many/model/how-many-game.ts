/**
 * How Many?: a group of the same animal appears, the child counts them and
 * taps the matching number. Pure and timer-free: the view decides when to
 * move on, so tests drive it directly.
 */

export const ANIMALS = [
  "🐥", "🐶", "🐱", "🐰", "🐸", "🦒", "🐮", "🐵",
  "🐻", "🐼", "🦁", "🐘", "🐟", "🐞", "🦋", "🐢",
] as const;

export type Animal = (typeof ANIMALS)[number];

/** The first rounds stay small; a correct answer every few rounds adds one. */
export const START_MAX = 3;
export const TOP_MAX = 9;
export const SOLVED_PER_STEP = 4;
/**
 * The number pad: always 1 to 9, in the same places every round, so a child
 * learns where each number lives instead of hunting for it.
 */
export const NUMBERS: readonly number[] = range(1, 9);

export type Answer = "correct" | "wrong" | "ignored";

export interface Round {
  id: number;
  animal: Animal;
  count: number;
  /** Animals tapped so far, by index, in the order they were tapped. */
  counted: readonly number[];
  /** Numbers already tried and wrong this round. */
  wrong: readonly number[];
  solved: boolean;
}

export class HowManyGame {
  private solvedCount = 0;
  private current: Round;
  stars: number;

  constructor(
    private readonly random: () => number = Math.random,
    stars = 0,
  ) {
    this.stars = stars;
    this.current = this.makeRound(0, null);
  }

  get round(): Round {
    return this.current;
  }

  /** The biggest group the next round can show. */
  get maxCount() {
    return Math.min(TOP_MAX, START_MAX + Math.floor(this.solvedCount / SOLVED_PER_STEP));
  }

  /**
   * Counts the animal at `index` and returns its number (1, 2, 3…), or null
   * when it was already counted or the round is over.
   */
  countAnimal(index: number): number | null {
    const round = this.current;
    if (
      round.solved ||
      !Number.isInteger(index) ||
      index < 0 ||
      index >= round.count ||
      round.counted.includes(index)
    ) {
      return null;
    }

    const counted = [...round.counted, index];
    this.current = { ...round, counted };
    return counted.length;
  }

  answer(choice: number): Answer {
    const round = this.current;
    if (round.solved || !NUMBERS.includes(choice) || round.wrong.includes(choice)) {
      return "ignored";
    }

    if (choice !== round.count) {
      this.current = { ...round, wrong: [...round.wrong, choice] };
      return "wrong";
    }

    this.current = { ...round, solved: true };
    this.solvedCount += 1;
    this.stars += 1;
    return "correct";
  }

  /** Moves on to a new round; does nothing until this one is solved. */
  next(): Round {
    if (this.current.solved) {
      this.current = this.makeRound(this.current.id + 1, this.current);
    }
    return this.current;
  }

  private makeRound(id: number, previous: Round | null): Round {
    const animals = ANIMALS.filter((animal) => animal !== previous?.animal);
    const animal = animals[this.pick(animals.length)] ?? ANIMALS[0];

    // Never the same number twice in a row, so each round needs a fresh count.
    const counts = range(1, this.maxCount).filter((n) => n !== previous?.count);
    const count = counts[this.pick(counts.length)] ?? 1;

    return {
      id,
      animal,
      count,
      counted: [],
      wrong: [],
      solved: false,
    };
  }

  private pick(length: number) {
    return Math.min(length - 1, Math.floor(this.random() * length));
  }
}

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, index) => from + index);
}

export function isStarCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}
