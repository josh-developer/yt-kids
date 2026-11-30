import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

async function loadBalloons() {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const server = await createServer({
    root,
    configFile: false,
    logLevel: "error",
    server: { middlewareMode: true },
  });

  try {
    return await server.ssrLoadModule("@repo/game-balloon-pop/model");
  } finally {
    await server.close();
  }
}

const {
  BalloonGame,
  ROUND_MS,
  START_HEALTH,
  ESCAPE_DAMAGE,
  RISE_MS,
  SPAWN_MS,
  POP_MS,
  LEVELS,
} = await loadBalloons();
const FAST = LEVELS.fast.speed;
const VIEW = { width: 1000, height: 600 };

/** Deterministic random, so tests cannot flake. */
function seeded(seed = 42) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 2 ** 32;
    return state / 2 ** 32;
  };
}

function started(level = "medium") {
  const game = new BalloonGame(VIEW, seeded());
  game.start(0, level);
  return game;
}

/** Steps the clock in frames, so the pause guard never kicks in. */
function run(game, from, to, onFrame = () => {}) {
  for (let now = from; now <= to; now += 16) {
    game.tick(now);
    onFrame(now);
    if (game.stage !== "play") return now;
  }
  return to;
}

function popAll(game, now) {
  for (const balloon of game.balloons) {
    if (balloon.poppedAt !== null) continue;
    const { x, y } = game.positionOf(balloon, now);
    game.tap(x * VIEW.width, y * VIEW.height, now);
  }
}

test("starts at full health with two minutes and a first balloon", () => {
  const game = started();
  assert.equal(game.health, START_HEALTH);
  assert.equal(game.health, 100);
  assert.equal(ROUND_MS, 120_000);
  assert.equal(game.secondsLeft(0), 120);
  assert.ok(game.balloons.length >= 1 && game.balloons.length <= 4);
  assert.equal(game.stage, "play");
});

test("a balloon starts below the sky and rises", () => {
  const game = started();
  const balloon = game.balloons[0];
  const start = game.positionOf(balloon, 0);
  const later = game.positionOf(balloon, 1000);
  assert.ok(start.y > 1, "starts hidden below the bottom edge");
  assert.ok(later.y < start.y, "moves up");
});

test("a tap on a balloon pops it; a far tap does not", () => {
  const game = started();
  run(game, 0, 1500);
  const balloon = game.balloons[0];
  const { x, y } = game.positionOf(balloon, 1500);
  assert.equal(game.tap(x * VIEW.width + 400, y * VIEW.height, 1500), null);
  const popped = game.tap(x * VIEW.width, y * VIEW.height, 1500);
  assert.equal(popped?.id, balloon.id);
  assert.equal(game.popped, 1);
  assert.equal(game.tap(x * VIEW.width, y * VIEW.height, 1501)?.id === balloon.id, false,
    "a popped balloon can't be popped twice");

  run(game, 1516, 1500 + POP_MS + 32);
  assert.ok(!game.balloons.some((b) => b.id === balloon.id), "burst is cleared");
});

test("every balloon that gets away costs 5% health", () => {
  const game = started();
  assert.equal(ESCAPE_DAMAGE, 5);
  run(game, 0, (RISE_MS.start / LEVELS.medium.speed) * 1.1);
  assert.ok(game.escaped >= 1);
  assert.equal(game.health, 100 - game.escaped * ESCAPE_DAMAGE);
});

test("it gets faster: more balloons, rising quicker, near the end", () => {
  const game = started();
  const early = { riseMs: Math.max(...game.balloons.map((b) => b.riseMs)) };
  let late;
  run(game, 0, ROUND_MS - 2000, (now) => {
    popAll(game, now);
    late = game.balloons.at(-1) ?? late;
  });
  assert.ok(late.riseMs < early.riseMs, `${late.riseMs} < ${early.riseMs}`);
  assert.ok(
    late.riseMs <=
      ((RISE_MS.start - (RISE_MS.start - RISE_MS.end) * 0.8) / LEVELS.medium.speed) * 1.06,
  );
  assert.ok(SPAWN_MS.end < SPAWN_MS.start);
});

test("popping every balloon for two minutes wins, with health intact", () => {
  const game = started();
  const end = run(game, 0, ROUND_MS + 100, (now) => popAll(game, now));
  assert.equal(game.stage, "won");
  assert.equal(game.health, 100);
  assert.ok(end >= ROUND_MS);
  assert.equal(game.balloons.length, 0);
  assert.equal(game.secondsLeft(end + 5000), 0);
});

test("letting twenty balloons escape loses before the time is up", () => {
  const game = started();
  const end = run(game, 0, ROUND_MS + 100);
  assert.equal(game.stage, "lost");
  assert.equal(game.health, 0);
  assert.ok(game.escaped >= 100 / ESCAPE_DAMAGE);
  assert.ok(end < ROUND_MS, "lost early");
  assert.equal(game.tap(500, 300, end + 10), null, "no popping after the end");
});

test("winning with some escapes keeps the health left", () => {
  const game = started();
  // Let the first few balloons go, then pop everything.
  const end = run(game, 0, ROUND_MS + 100, (now) => {
    if (now > 20_000) popAll(game, now);
  });
  assert.equal(game.stage, "won");
  assert.ok(game.health < 100 && game.health > 0, `health ${game.health}`);
  assert.equal(game.health, 100 - game.escaped * ESCAPE_DAMAGE);
  assert.ok(end >= ROUND_MS);
});

test("a hidden tab pauses the game instead of losing every balloon", () => {
  const game = started();
  run(game, 0, 1000);
  const before = game.balloons.length;
  game.tick(61_000);
  assert.equal(game.escaped, 0);
  assert.equal(game.health, 100);
  assert.equal(game.balloons.length, before);
  assert.ok(game.secondsLeft(61_000) >= 118);
});

test("restart brings back full health and the whole clock", () => {
  const game = started();
  const end = run(game, 0, ROUND_MS + 100);
  assert.equal(game.stage, "lost");
  game.start(end + 1000);
  assert.equal(game.stage, "play");
  assert.equal(game.health, 100);
  assert.equal(game.escaped, 0);
  assert.equal(game.secondsLeft(end + 1000), 120);
});

test("balloons stay fully on screen across the width", () => {
  for (let seed = 1; seed < 30; seed += 1) {
    const game = new BalloonGame(VIEW, seeded(seed));
    game.start(0);
    run(game, 0, 10_000, (now) => popAll(game, now));
    for (const balloon of game.balloons) {
      const r = 0.085 * Math.min(VIEW.width, VIEW.height);
      assert.ok(balloon.x * VIEW.width - r >= 0, `x ${balloon.x}`);
      assert.ok(balloon.x * VIEW.width + r <= VIEW.width, `x ${balloon.x}`);
    }
  }
});

test("waits for a speed to be picked before the clock starts", () => {
  const game = new BalloonGame(VIEW, seeded());
  assert.equal(game.stage, "ready");
  assert.equal(game.tick(5000), false);
  assert.equal(game.balloons.length, 0);
  assert.equal(game.secondsLeft(5000), 120);
  game.start(6000, "slow");
  assert.equal(game.stage, "play");
  assert.equal(game.level, "slow");
});

test("slow is slower than medium, medium slower than fast", () => {
  assert.ok(LEVELS.slow.speed < LEVELS.medium.speed);
  assert.ok(LEVELS.medium.speed < LEVELS.fast.speed);
  assert.ok(Math.abs(FAST - 1.15) < 1e-9, "fast keeps the 15% boost");

  const rise = (level) => {
    const game = new BalloonGame(VIEW, seeded(1));
    game.start(0, level);
    return Math.max(...game.balloons.map((b) => b.riseMs));
  };
  assert.ok(rise("slow") > rise("medium") && rise("medium") > rise("fast"));
});

test("slow sends fewer balloons over the round than fast", () => {
  const count = (level) => {
    const game = new BalloonGame(VIEW, seeded(2));
    game.start(0, level);
    const seen = new Set();
    run(game, 0, ROUND_MS, (now) => {
      for (const b of game.balloons) seen.add(b.id);
      popAll(game, now);
    });
    return seen.size;
  };
  const slow = count("slow");
  const fast = count("fast");
  assert.ok(slow < fast * 0.65, `slow ${slow} vs fast ${fast}`);
});

test("restart keeps the level unless a new one is picked", () => {
  const game = started("slow");
  const end = run(game, 0, ROUND_MS + 100);
  game.start(end + 10);
  assert.equal(game.level, "slow");
  game.start(end + 20, "fast");
  assert.equal(game.level, "fast");
});

test("balloons come in waves of 1, 2, 3 or 4, side by side without touching", () => {
  const sizes = new Map();
  for (let seed = 1; seed <= 20; seed += 1) {
    const game = new BalloonGame(VIEW, seeded(seed));
    game.start(0, "fast");
    const seen = new Map();
    run(game, 0, 30_000, (now) => {
      for (const b of game.balloons) {
        if (!seen.has(b.id)) seen.set(b.id, b);
      }
      popAll(game, now);
    });
    const waves = Map.groupBy(seen.values(), (b) => b.wave);
    for (const wave of waves.values()) {
      sizes.set(wave.length, (sizes.get(wave.length) ?? 0) + 1);
      const xs = wave.map((b) => b.x * VIEW.width).sort((a, b) => a - b);
      for (let i = 1; i < xs.length; i += 1) {
        const gap = xs[i] - xs[i - 1];
        assert.ok(gap >= 0.085 * 2 * Math.min(VIEW.width, VIEW.height), `gap ${gap}`);
      }
    }
  }
  assert.deepEqual([...sizes.keys()].sort(), LEVELS.fast.waves.map((w) => w.size));
  assert.ok(sizes.get(1) > sizes.get(4), "single balloons are the most common");
});

test("slow never sends four at once", () => {
  for (let seed = 1; seed <= 10; seed += 1) {
    const game = new BalloonGame(VIEW, seeded(seed));
    game.start(0, "slow");
    const seen = new Map();
    run(game, 0, 60_000, (now) => {
      for (const b of game.balloons) seen.set(b.id, b);
      popAll(game, now);
    });
    const waves = Map.groupBy(seen.values(), (b) => b.wave);
    for (const wave of waves.values()) assert.ok(wave.length <= 3);
  }
});

test("pausing freezes balloons, health and the clock", () => {
  const game = started();
  run(game, 0, 3000);
  const balloon = game.balloons.find((b) => b.poppedAt === null);
  const before = game.positionOf(balloon, 3000);

  game.pause(3000);
  assert.equal(game.stage, "paused");
  // A long pause: nothing moves, nothing escapes, the clock stands still.
  assert.equal(game.tick(60_000), false);
  assert.deepEqual(game.positionOf(balloon, 60_000), before);
  assert.equal(game.secondsLeft(60_000), game.secondsLeft(3000));
  assert.equal(game.health, 100);
  const { x, y } = before;
  assert.equal(game.tap(x * VIEW.width, y * VIEW.height, 60_000), null, "no popping while paused");
});

test("resume carries on exactly where the pause left off", () => {
  const game = started();
  run(game, 0, 3000);
  const balloon = game.balloons.find((b) => b.poppedAt === null);
  const before = game.positionOf(balloon, 3000);
  const secondsBefore = game.secondsLeft(3000);

  game.pause(3000);
  game.resume(50_000);
  assert.equal(game.stage, "play");
  const current = () => game.balloons.find((b) => b.id === balloon.id);
  const after = game.positionOf(current(), 50_000);
  assert.ok(Math.abs(after.y - before.y) < 1e-9);
  assert.equal(game.secondsLeft(50_000), secondsBefore);
  run(game, 50_000, 51_000);
  assert.ok(game.positionOf(current(), 51_000).y < before.y, "rising again");
});

test("restart from the pause screen starts a fresh round", () => {
  const game = started("medium");
  run(game, 0, 20_000);
  game.pause(20_000);
  game.start(30_000);
  assert.equal(game.stage, "play");
  assert.equal(game.health, 100);
  assert.equal(game.secondsLeft(30_000), 120);
  assert.equal(game.level, "medium");
});

test("changing speed while paused applies without restarting", () => {
  const game = started("slow");
  run(game, 0, 5000);
  game.pause(5000);
  game.setLevel("fast");
  game.resume(6000);
  assert.equal(game.level, "fast");
  assert.ok(game.secondsLeft(6000) < 120, "same round continues");
});

test("pause does nothing before the start or after the end", () => {
  const ready = new BalloonGame(VIEW, seeded());
  ready.pause(0);
  assert.equal(ready.stage, "ready");
  const game = started();
  const end = run(game, 0, ROUND_MS + 100);
  game.pause(end + 1);
  assert.equal(game.stage, "lost");
});
