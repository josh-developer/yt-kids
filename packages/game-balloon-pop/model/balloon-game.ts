/**
 * Balloon Pop: balloons float up from the bottom of the sky; tap them before
 * they fly off the top. Each one that gets away costs 5% health. Survive the
 * two-minute round with any health left and you win; run out and you lose.
 * It starts slow and gets faster: balloons come more often and rise quicker
 * as the clock runs down. They come in waves of one, two, three or four,
 * side by side. A speed level — slow, medium or fast — sets the pace.
 *
 * A pure, time-driven state machine like the other games: the view calls
 * `tick(now)` every frame and `tap(...)` on every touch, and renders from
 * `balloons`. No timers inside, so it is testable with a fake clock.
 */

/**
 * "ready" waits for a speed to be picked; the clock runs only in "play" and
 * stands still in "paused".
 */
export type Stage = "ready" | "play" | "paused" | "won" | "lost";

export const ROUND_MS = 120_000;
export const START_HEALTH = 100;
/** Health lost for every balloon that floats away. */
export const ESCAPE_DAMAGE = 5;

/** Time between waves of one balloon, at speed 1: slow start, quick end. */
export const SPAWN_MS = { start: 1500, end: 480 } as const;
/** How long a balloon takes to rise from below the sky to above it, at speed 1. */
export const RISE_MS = { start: 7000, end: 2900 } as const;

export type Level = "slow" | "medium" | "fast";

export interface LevelTuning {
  /** Multiplies how fast everything moves and how often waves come. */
  speed: number;
  /** How many balloons a wave brings, and how likely each count is. */
  waves: readonly { size: number; weight: number }[];
  /** A bigger wave buys a longer breather before the next, per extra balloon. */
  gapPerExtra: number;
}

export const LEVELS: Record<Level, LevelTuning> = {
  // Mostly single balloons, drifting up gently: for the littlest ones.
  slow: {
    speed: 0.7,
    waves: [
      { size: 1, weight: 0.6 },
      { size: 2, weight: 0.3 },
      { size: 3, weight: 0.1 },
    ],
    gapPerExtra: 0.9,
  },
  medium: {
    speed: 0.85,
    waves: [
      { size: 1, weight: 0.45 },
      { size: 2, weight: 0.3 },
      { size: 3, weight: 0.15 },
      { size: 4, weight: 0.1 },
    ],
    gapPerExtra: 0.7,
  },
  fast: {
    speed: 1.15,
    waves: [
      { size: 1, weight: 0.35 },
      { size: 2, weight: 0.3 },
      { size: 3, weight: 0.2 },
      { size: 4, weight: 0.15 },
    ],
    gapPerExtra: 0.5,
  },
};

export const LEVEL_IDS = Object.keys(LEVELS) as Level[];

export function isLevel(value: unknown): value is Level {
  return typeof value === "string" && Object.hasOwn(LEVELS, value);
}
/** Balloons in a wave set off within this long of each other, not in a rigid row. */
const WAVE_STAGGER_MS = 320;

/** Balloon radius as a share of the stage's shorter side. */
export const BALLOON_RADIUS = 0.085;
/** Small fingers miss a little: anything this close pops the balloon. */
const HIT_RADIUS = BALLOON_RADIUS * 1.35;
/** The string hangs this far (in radii) below the balloon's centre. */
const STRING_LENGTH = 2.6;
/** How long a popped balloon stays on screen for its burst. */
export const POP_MS = 450;
/** A frame gap longer than this means the game was hidden: pause, don't punish. */
const PAUSE_GAP_MS = 500;

export const COLORS = [
  "red",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "pink",
] as const;

export type BalloonColor = (typeof COLORS)[number];

export interface Balloon {
  readonly id: number;
  /** Balloons released together share a wave number. */
  readonly wave: number;
  readonly color: BalloonColor;
  /** Centre across the sky, as a fraction of the stage's width. */
  readonly x: number;
  readonly spawnedAt: number;
  readonly riseMs: number;
  /** Set once tapped: it bursts here instead of rising further. */
  readonly poppedAt: number | null;
  /** Height (fraction of the stage) at the moment it was popped. */
  readonly poppedY: number | null;
}

export interface Viewport {
  width: number;
  height: number;
}

type Random = () => number;

export class BalloonGame {
  private list: Balloon[] = [];
  private nextId = 1;
  private nextWave = 1;
  private startedAt = 0;
  private lastTickAt = 0;
  private nextSpawnAt = 0;
  private healthNow = START_HEALTH;
  private stageNow: Stage = "ready";
  private levelNow: Level = "medium";
  private poppedCount = 0;
  private escapedCount = 0;
  private lastColor: BalloonColor | null = null;
  private elapsedAtEnd = 0;
  private pausedAt = 0;

  constructor(
    private viewport: Viewport,
    private readonly random: Random = Math.random,
  ) {}

  get balloons(): readonly Balloon[] {
    return this.list;
  }

  get level() {
    return this.levelNow;
  }

  get health() {
    return this.healthNow;
  }

  get stage() {
    return this.stageNow;
  }

  get popped() {
    return this.poppedCount;
  }

  get escaped() {
    return this.escapedCount;
  }

  resize(viewport: Viewport) {
    this.viewport = viewport;
  }

  /** Starts a round at `level` (or the last level used). */
  start(now: number, level: Level = this.levelNow) {
    this.levelNow = level;
    this.list = [];
    this.healthNow = START_HEALTH;
    this.stageNow = "play";
    this.poppedCount = 0;
    this.escapedCount = 0;
    this.lastColor = null;
    this.startedAt = now;
    this.lastTickAt = now;
    // The first balloon arrives right away, so there is something to tap.
    this.nextSpawnAt = now;
    this.tick(now);
  }

  /** Freezes the round: no balloons move, nothing escapes, the clock stops. */
  pause(now: number) {
    if (this.stageNow !== "play") {
      return;
    }
    this.tick(now);
    if (this.stageNow === "play") {
      this.stageNow = "paused";
      this.pausedAt = now;
    }
  }

  /** Carries on exactly where the pause left off. */
  resume(now: number) {
    if (this.stageNow !== "paused") {
      return;
    }
    this.shiftClocks(now - this.pausedAt);
    this.lastTickAt = now;
    this.stageNow = "play";
  }

  /** Changes the pace from the next wave on, without restarting. */
  setLevel(level: Level) {
    this.levelNow = level;
  }

  /** The moment the game is showing: frozen while paused. */
  private clock(now: number) {
    return this.stageNow === "paused" ? this.pausedAt : now;
  }

  /** How far through the round we are, 0 → 1. */
  progress(now: number) {
    return clamp((now - this.startedAt) / ROUND_MS, 0, 1);
  }

  /** Whole seconds left on the clock. */
  secondsLeft(now: number) {
    if (this.stageNow === "ready") {
      return ROUND_MS / 1000;
    }
    const elapsed =
      this.stageNow === "play" || this.stageNow === "paused"
        ? this.clock(now) - this.startedAt
        : this.elapsedAtEnd;
    return Math.max(0, Math.ceil((ROUND_MS - elapsed) / 1000));
  }

  /** Where a balloon's centre is now, as fractions of the stage. */
  positionOf(balloon: Balloon, now: number) {
    if (balloon.poppedY !== null) {
      return { x: balloon.x, y: balloon.poppedY };
    }
    const { from, to } = this.travel();
    const t = clamp((this.clock(now) - balloon.spawnedAt) / balloon.riseMs, 0, 1);
    return { x: balloon.x, y: from + (to - from) * t };
  }

  /**
   * Advances the clock: new balloons, balloons that floated away, popped ones
   * that finished bursting, and the end of the round. True if anything changed.
   */
  tick(now: number): boolean {
    if (this.stageNow !== "play") {
      return false;
    }

    // Hidden tab or a stalled frame: shift every clock forward, as if paused.
    const gap = now - this.lastTickAt;
    if (gap > PAUSE_GAP_MS) {
      this.shiftClocks(gap);
    }
    this.lastTickAt = now;

    let changed = false;

    while (this.nextSpawnAt <= now && this.nextSpawnAt - this.startedAt < ROUND_MS) {
      const wave = this.spawnWave(this.nextSpawnAt);
      this.list.push(...wave);
      const { speed, gapPerExtra } = LEVELS[this.levelNow];
      const gap = lerp(SPAWN_MS.start, SPAWN_MS.end, this.ease(this.nextSpawnAt)) / speed;
      this.nextSpawnAt += gap * (1 + gapPerExtra * (wave.length - 1));
      changed = true;
    }

    const kept: Balloon[] = [];
    for (const balloon of this.list) {
      if (balloon.poppedAt !== null) {
        if (now - balloon.poppedAt < POP_MS) {
          kept.push(balloon);
        } else {
          changed = true;
        }
      } else if (now - balloon.spawnedAt >= balloon.riseMs) {
        this.escapedCount += 1;
        this.healthNow = Math.max(0, this.healthNow - ESCAPE_DAMAGE);
        changed = true;
      } else {
        kept.push(balloon);
      }
    }
    this.list = kept;

    if (this.healthNow <= 0) {
      this.finish("lost");
      return true;
    }
    if (now - this.startedAt >= ROUND_MS) {
      this.finish("won");
      return true;
    }

    return changed;
  }

  /**
   * A touch at `(x, y)` in stage pixels. Pops the frontmost balloon close
   * enough to it; returns that balloon, or null if the tap missed.
   */
  tap(x: number, y: number, now: number): Balloon | null {
    this.tick(now);
    if (this.stageNow !== "play") {
      return null;
    }

    const { width, height } = this.viewport;
    const reach = HIT_RADIUS * Math.min(width, height);
    // Newer balloons are drawn on top, so they get first claim on a tap.
    for (let index = this.list.length - 1; index >= 0; index -= 1) {
      const balloon = this.list[index];
      if (!balloon || balloon.poppedAt !== null) {
        continue;
      }
      const position = this.positionOf(balloon, now);
      const distance = Math.hypot(x - position.x * width, y - position.y * height);
      if (distance <= reach) {
        const popped = { ...balloon, poppedAt: now, poppedY: position.y };
        this.list[index] = popped;
        this.poppedCount += 1;
        return popped;
      }
    }
    return null;
  }

  private finish(stage: Stage) {
    this.stageNow = stage;
    this.elapsedAtEnd = Math.min(ROUND_MS, this.lastTickAt - this.startedAt);
    this.list = [];
  }

  /** Eased progress, so the speed-up is gentle at first and steeper later. */
  private ease(now: number) {
    const p = this.progress(now);
    return p * (0.6 + 0.4 * p);
  }

  /** From just below the sky to just above it, string and all. */
  private travel() {
    const { width, height } = this.viewport;
    const radius = (BALLOON_RADIUS * Math.min(width, height)) / height;
    return { from: 1 + radius * 1.2, to: -radius * STRING_LENGTH };
  }

  private shiftClocks(by: number) {
    this.startedAt += by;
    this.nextSpawnAt += by;
    this.list = this.list.map((balloon) => ({
      ...balloon,
      spawnedAt: balloon.spawnedAt + by,
      poppedAt: balloon.poppedAt === null ? null : balloon.poppedAt + by,
    }));
  }

  /** One, two, three or four balloons side by side, never overlapping. */
  private spawnWave(now: number): Balloon[] {
    const { width, height } = this.viewport;
    const unit = Math.min(width, height);
    const margin = Math.min(0.5, (BALLOON_RADIUS * 1.3 * unit) / width);
    const usable = 1 - 2 * margin;
    // Lanes far enough apart that neighbours never touch.
    const spacing = (BALLOON_RADIUS * 2.3 * unit) / width;
    const laneCount = Math.max(1, Math.floor(usable / spacing) + 1);
    const step = laneCount > 1 ? usable / (laneCount - 1) : 0;
    const size = Math.min(this.pickWaveSize(), laneCount);

    const lanes = Array.from({ length: laneCount }, (_, index) => index);
    const chosen: number[] = [];
    for (let index = 0; index < size; index += 1) {
      const pick = Math.floor(this.random() * lanes.length);
      chosen.push(...lanes.splice(pick, 1));
    }

    const wave = this.nextWave++;
    const riseMs = lerp(RISE_MS.start, RISE_MS.end, this.ease(now)) / LEVELS[this.levelNow].speed;
    return chosen.map((lane) => {
      // A little wiggle inside the lane, so waves don't look like a grid.
      const jitter = (this.random() - 0.5) * Math.max(0, step - spacing);
      const x = laneCount > 1 ? margin + lane * step + jitter : 0.5;
      return {
        id: this.nextId++,
        wave,
        color: this.pickColor(),
        x,
        spawnedAt: now + this.random() * (size > 1 ? WAVE_STAGGER_MS : 0),
        riseMs: riseMs * (0.94 + this.random() * 0.12),
        poppedAt: null,
        poppedY: null,
      };
    });
  }

  private pickWaveSize() {
    let roll = this.random();
    for (const { size, weight } of LEVELS[this.levelNow].waves) {
      roll -= weight;
      if (roll < 0) {
        return size;
      }
    }
    return 1;
  }

  /** A random colour, never the same one twice in a row. */
  private pickColor(): BalloonColor {
    const colors = COLORS.filter((color) => color !== this.lastColor);
    const color = colors[Math.floor(this.random() * colors.length)] ?? "red";
    this.lastColor = color;
    return color;
  }
}

function lerp(from: number, to: number, t: number) {
  return from + (to - from) * t;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
