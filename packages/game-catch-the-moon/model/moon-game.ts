/**
 * Catch the Moon, for toddlers: a sky friend — the moon, the sun, a planet,
 * a cloud... — appears somewhere in the sky; a tap within the window makes it
 * smile, burst into stars and drift off to the nearest corner. Missed, it
 * looks sad and sinks away. Then the next friend. Endless, no score, no
 * losing. ("Moon" below means whichever friend is up this round.)
 *
 * A pure, time-driven state machine: the view calls `tick(now)` every frame
 * and `tap(...)` on every touch, and renders from `moon`. No timers inside, so
 * it is testable with a fake clock.
 */

export type MoonPhase =
  | "appearing"
  | "waiting"
  | "celebrating"
  | "leaving"
  | "sad"
  | "sinking"
  | "gap";

/** Phase lengths in ms. `appearing + waiting` is the 3 s to react. */
export const TIMING: Record<MoonPhase, number> = {
  appearing: 450,
  waiting: 2550,
  celebrating: 750,
  leaving: 1500,
  sad: 650,
  sinking: 1200,
  gap: 550,
};

const NEXT_PHASE: Record<MoonPhase, MoonPhase | "spawn"> = {
  appearing: "waiting",
  waiting: "sad",
  celebrating: "leaving",
  leaving: "gap",
  sad: "sinking",
  sinking: "gap",
  gap: "spawn",
};

/**
 * The game as a whole. Catching every kind at least once ends the round:
 * "gathering" shows the whole collection, "farewell" sends them off, and
 * "done" waits for a restart.
 */
export type Stage = "play" | "gathering" | "farewell" | "done";

export const FINALE_MS = {
  gathering: 2000,
  farewell: 1700,
} as const;

/** Moon radius as a share of the stage's shorter side. */
export const MOON_RADIUS = 0.15;
/** Small hands are imprecise: anything this close to the moon catches it. */
const HIT_RADIUS = MOON_RADIUS * 1.6;
/** Keep a new moon this far (in moon radii) from the last one. */
const MIN_JUMP = MOON_RADIUS * 3;
const EDGE_MARGIN = 0.04;
/** Room kept clear at the bottom for the countdown, so the moon never covers it. */
const COUNTDOWN_SPACE = 0.11;

/** How long a moon can be caught, from the moment it starts to appear. */
export const REACT_MS = TIMING.appearing + TIMING.waiting;

export interface Moon {
  readonly id: number;
  /** Which sky friend this round is: one of the kinds the game was given. */
  readonly kind: string;
  readonly phase: MoonPhase;
  /** Centre, as fractions of the stage's width and height. */
  readonly x: number;
  readonly y: number;
  /** The corner a caught moon drifts to, as fractions (0 or 1). */
  readonly corner: { readonly x: 0 | 1; readonly y: 0 | 1 };
  readonly phaseStartedAt: number;
  /** When it started to appear: the countdown runs from here. */
  readonly appearedAt: number;
}

export interface Viewport {
  width: number;
  height: number;
}

type Random = () => number;

export class MoonGame {
  private current: Moon | null = null;
  private nextId = 1;
  private caughtCount = 0;
  private caughtKinds = new Set<string>();
  private stageNow: Stage = "play";
  private stageStartedAt = 0;

  constructor(
    private viewport: Viewport,
    private readonly random: Random = Math.random,
    private readonly kinds: readonly string[] = ["moon"],
  ) {}

  get moon() {
    return this.current;
  }

  get caught() {
    return this.caughtCount;
  }

  get stage() {
    return this.stageNow;
  }

  /** The kinds caught at least once this round. */
  get collected(): ReadonlySet<string> {
    return this.caughtKinds;
  }

  get isCollectionComplete() {
    return this.kinds.every((kind) => this.caughtKinds.has(kind));
  }

  resize(viewport: Viewport) {
    this.viewport = viewport;
  }

  start(now: number) {
    this.stageNow = "play";
    this.stageStartedAt = now;
    this.current = this.spawn(now, null);
  }

  /** A fresh round: empty collection, first friend on its way. */
  restart(now: number) {
    this.caughtKinds = new Set();
    this.caughtCount = 0;
    this.start(now);
  }

  /**
   * Whole seconds left to catch the moon — 3, 2, 1 — or null once it can no
   * longer be caught.
   */
  secondsLeft(now: number): number | null {
    const moon = this.current;
    if (!moon || (moon.phase !== "appearing" && moon.phase !== "waiting")) {
      return null;
    }

    const left = REACT_MS - (now - moon.appearedAt);
    return left > 0 ? Math.ceil(left / 1000) : null;
  }

  /** Advances through any phases whose time is up. True if anything changed. */
  tick(now: number): boolean {
    if (this.stageNow !== "play") {
      return this.tickFinale(now);
    }

    const moon = this.current;
    if (!moon) {
      return false;
    }

    let next = moon;
    // A long pause (a backgrounded tab) can cover several phases at once.
    while (now - next.phaseStartedAt >= TIMING[next.phase]) {
      const endedAt = next.phaseStartedAt + TIMING[next.phase];
      const following = NEXT_PHASE[next.phase];
      // The last friend has drifted away: show the whole collection.
      if (following === "spawn" && this.isCollectionComplete) {
        this.current = null;
        this.stageNow = "gathering";
        this.stageStartedAt = endedAt;
        this.tickFinale(now);
        return true;
      }
      next =
        following === "spawn"
          ? this.spawn(Math.max(endedAt, now - TIMING.appearing), next)
          : { ...next, phase: following, phaseStartedAt: endedAt };
    }

    this.current = next;
    return next !== moon;
  }

  /**
   * A touch at `(x, y)` in stage pixels. Catches the moon if it is close
   * enough and still catchable; returns whether it did.
   */
  tap(x: number, y: number, now: number): boolean {
    this.tick(now);
    const moon = this.current;
    if (!moon || (moon.phase !== "appearing" && moon.phase !== "waiting")) {
      return false;
    }

    const { width, height } = this.viewport;
    const unit = Math.min(width, height);
    const distance = Math.hypot(x - moon.x * width, y - moon.y * height);
    if (distance > HIT_RADIUS * unit) {
      return false;
    }

    this.caughtCount += 1;
    this.caughtKinds.add(moon.kind);
    this.current = { ...moon, phase: "celebrating", phaseStartedAt: now };
    return true;
  }

  private tickFinale(now: number) {
    let changed = false;
    while (
      (this.stageNow === "gathering" || this.stageNow === "farewell") &&
      now - this.stageStartedAt >= FINALE_MS[this.stageNow]
    ) {
      this.stageStartedAt += FINALE_MS[this.stageNow];
      this.stageNow = this.stageNow === "gathering" ? "farewell" : "done";
      changed = true;
    }
    return changed;
  }

  /** A random kind, never the same one twice in a row. */
  private pickKind(previous: string | undefined) {
    const choices =
      this.kinds.length > 1
        ? this.kinds.filter((kind) => kind !== previous)
        : this.kinds;
    return choices[Math.floor(this.random() * choices.length)] ?? "moon";
  }

  private spawn(now: number, previous: Moon | null): Moon {
    const { width, height } = this.viewport;
    const unit = Math.min(width, height);
    // Keep the whole moon on screen, clear of the edges.
    const marginX = Math.min(0.5, (MOON_RADIUS + EDGE_MARGIN) * (unit / width));
    const marginTop = Math.min(0.5, (MOON_RADIUS + EDGE_MARGIN) * (unit / height));
    const marginBottom = Math.min(
      0.5,
      (MOON_RADIUS + EDGE_MARGIN + COUNTDOWN_SPACE) * (unit / height),
    );

    let x = 0.5;
    let y = 0.5;
    for (let attempt = 0; attempt < 12; attempt += 1) {
      x = marginX + this.random() * (1 - 2 * marginX);
      y = marginTop + this.random() * Math.max(0, 1 - marginTop - marginBottom);
      if (
        !previous ||
        Math.hypot((x - previous.x) * width, (y - previous.y) * height) >=
          MIN_JUMP * unit
      ) {
        break;
      }
    }

    return {
      id: this.nextId++,
      kind: this.pickKind(previous?.kind),
      phase: "appearing",
      x,
      y,
      corner: { x: x < 0.5 ? 0 : 1, y: y < 0.5 ? 0 : 1 },
      phaseStartedAt: now,
      appearedAt: now,
    };
  }
}
