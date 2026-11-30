/**
 * Pop the Number: balloons carry the numbers 1 to 10, or the letters A to Z,
 * scattered in random places, and the child pops them in order. At most ten
 * balloons fly at once; the alphabet comes a screen at a time (A–J, K–T,
 * U–Z). Pure and timer-free: the view owns animation, sound and the pause
 * between screens, so tests drive it directly.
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

export function isMode(value: unknown): value is Mode {
  return MODES.includes(value as Mode);
}

export class PopNumberGame {
  /** This screen's balloons in their on-screen order, shuffled. */
  balloons: readonly Balloon[] = [];
  /** The sequence index the child should pop next. */
  next = 0;
  /** Counts screens shown, so the view can re-key the balloons. */
  screen = 0;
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

  /** Every balloon on this screen is popped but more of the sequence waits. */
  get screenCleared() {
    return !this.done && this.balloons.every((balloon) => this.isPopped(balloon.index));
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

  /** Brings the next screen of balloons once this one is cleared. */
  nextScreen() {
    if (this.screenCleared) {
      this.fill();
    }
  }

  setMode(mode: Mode) {
    this.mode = mode;
    this.restart();
  }

  /** A fresh round from the start, in new places and colours. */
  restart() {
    this.next = 0;
    this.fill();
  }

  private fill() {
    const indexes = shuffle(
      range(this.next, Math.min(this.sequence.length, this.next + PER_SCREEN) - 1),
      this.random,
    );
    // Colours run round the rainbow from a random start, so neighbours on
    // screen never share one.
    const offset = Math.floor(this.random() * COLORS.length);
    this.balloons = indexes.map((index, place) => ({
      index,
      label: this.sequence[index] ?? "",
      color: COLORS[(offset + place) % COLORS.length] ?? "red",
    }));
    this.screen += 1;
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
