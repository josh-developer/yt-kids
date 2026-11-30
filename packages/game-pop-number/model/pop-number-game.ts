/**
 * Pop the Number: balloons carry the numbers 1 to 10, or the letters A to Z,
 * scattered in random places, and the child pops them in order. At most ten
 * balloons fly at once: a popped balloon's spot is refilled with the next
 * letter not yet shown, so the alphabet keeps rolling in. Pure and
 * timer-free: the view owns animation, sound and the refill delay, so tests
 * drive it directly.
 */

export const MODES = ["numbers", "letters"] as const;
export type Mode = (typeof MODES)[number];

export const SEQUENCES: Record<Mode, readonly string[]> = {
  numbers: Array.from({ length: 10 }, (_, index) => String(index + 1)),
  letters: Array.from({ length: 26 }, (_, index) => String.fromCharCode(65 + index)),
};

/** The most balloons on screen at once, so each stays big enough to tap. */
export const PER_SCREEN = 10;

export const COLORS = ["red", "orange", "yellow", "green", "blue", "purple", "pink"] as const;
export type BalloonColor = (typeof COLORS)[number];

export interface Balloon {
  /** The balloon's place in the whole sequence: 0 for "1" or "A". */
  index: number;
  label: string;
  color: BalloonColor;
}

export type TapResult = "popped" | "wrong" | "ignored";

export class PopNumberGame {
  /** The balloons by spot on screen; a popped one waits there for a refill. */
  balloons: readonly Balloon[] = [];
  /** The sequence index the child should pop next. */
  next = 0;
  /** How much of the sequence has been put on screen so far. */
  shown = 0;
  /** Counts rounds, so the view can re-key the balloons. */
  round = 0;
  mode: Mode;

  constructor(
    private readonly random: () => number = Math.random,
    mode: Mode = "numbers",
  ) {
    this.mode = mode;
    this.restart();
  }

  get sequence() {
    return SEQUENCES[this.mode];
  }

  /** The label to pop next, or null once the whole sequence is done. */
  get nextLabel(): string | null {
    return this.sequence[this.next] ?? null;
  }

  get done() {
    return this.next >= this.sequence.length;
  }

  /** Whether some of the sequence has not been on screen yet. */
  get hasMore() {
    return this.shown < this.sequence.length;
  }

  isPopped(index: number) {
    return index < this.next;
  }

  /** Pops the balloon at sequence `index` if it is next; another is wrong. */
  tap(index: number): TapResult {
    const onScreen = this.balloons.some((balloon) => balloon.index === index);
    if (this.done || !onScreen || this.isPopped(index)) {
      return "ignored";
    }
    if (index !== this.next) {
      return "wrong";
    }
    this.next += 1;
    return "popped";
  }

  /** The spot on screen holding the balloon at sequence `index`, or -1. */
  spotOf(index: number) {
    return this.balloons.findIndex((balloon) => balloon.index === index);
  }

  /**
   * Puts the next unseen item into `spot` if its balloon was popped. Returns
   * whether a new balloon appeared.
   */
  refill(spot: number): boolean {
    const old = this.balloons[spot];
    if (!old || !this.isPopped(old.index) || !this.hasMore) {
      return false;
    }
    const balloons = [...this.balloons];
    balloons[spot] = this.makeBalloon(this.shown, this.colorFor(spot));
    this.shown += 1;
    this.balloons = balloons;
    return true;
  }

  setMode(mode: Mode) {
    this.mode = mode;
    this.restart();
  }

  /** A fresh round from the start, in new places and colours. */
  restart() {
    this.next = 0;
    this.shown = Math.min(this.sequence.length, PER_SCREEN);
    const indexes = shuffle(range(0, this.shown - 1), this.random);
    // Colours run round the rainbow from a random start, so neighbours on
    // screen never share one.
    const offset = Math.floor(this.random() * COLORS.length);
    this.balloons = indexes.map((index, spot) =>
      this.makeBalloon(index, COLORS[(offset + spot) % COLORS.length] ?? "red"),
    );
    this.round += 1;
  }

  private makeBalloon(index: number, color: BalloonColor): Balloon {
    return { index, label: this.sequence[index] ?? "", color };
  }

  /** A random colour that differs from the spots on either side. */
  private colorFor(spot: number): BalloonColor {
    const taken = [this.balloons[spot - 1]?.color, this.balloons[spot + 1]?.color];
    const free = COLORS.filter((color) => !taken.includes(color));
    return free[Math.min(free.length - 1, Math.floor(this.random() * free.length))] ?? "red";
  }
}

function range(from: number, to: number): number[] {
  return Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index);
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.min(index, Math.floor(random() * (index + 1)));
    [result[index], result[other]] = [result[other] as T, result[index] as T];
  }
  return result;
}
