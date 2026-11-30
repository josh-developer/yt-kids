import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

async function loadMoon() {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const server = await createServer({
    root,
    configFile: false,
    logLevel: "error",
    server: { middlewareMode: true },
  });

  try {
    return await server.ssrLoadModule("@repo/game-catch-the-moon/model");
  } finally {
    await server.close();
  }
}

const { MoonGame, TIMING, MOON_RADIUS, REACT_MS, FINALE_MS } = await loadMoon();
const VIEW = { width: 1000, height: 600 };

/** Deterministic random, so placement tests cannot flake. */
function seeded(seed = 42) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 2 ** 32;
    return state / 2 ** 32;
  };
}

function started(random = seeded()) {
  const game = new MoonGame(VIEW, random);
  game.start(0);
  return game;
}

function centre(game) {
  return { x: game.moon.x * VIEW.width, y: game.moon.y * VIEW.height };
}

test("gives a toddler three seconds to react", () => {
  assert.equal(REACT_MS, 3000);
  assert.equal(TIMING.appearing + TIMING.waiting, REACT_MS);
});

test("counts down 3, 2, 1, then nothing once it can't be caught", () => {
  const game = started();
  assert.equal(game.secondsLeft(0), 3);
  assert.equal(game.secondsLeft(999), 3);
  assert.equal(game.secondsLeft(1000), 2);
  game.tick(2500);
  assert.equal(game.secondsLeft(2500), 1);
  game.tick(REACT_MS);
  assert.equal(game.secondsLeft(REACT_MS), null);
});

test("a caught moon stops the countdown", () => {
  const game = started();
  const { x, y } = centre(game);
  game.tap(x, y, 500);
  assert.equal(game.secondsLeft(500), null);
});

test("a moon appears fully on screen", () => {
  for (let i = 0; i < 50; i += 1) {
    const game = started(seeded(i + 1));
    const { x, y } = centre(game);
    const r = MOON_RADIUS * Math.min(VIEW.width, VIEW.height);
    assert.ok(x - r >= 0 && x + r <= VIEW.width, `x ${x}`);
    const countdownRoom = 0.11 * Math.min(VIEW.width, VIEW.height);
    assert.ok(y - r >= 0 && y + r + countdownRoom <= VIEW.height, `y ${y}`);
    assert.equal(game.moon.phase, "appearing");
  }
});

test("a tap on the moon catches it, smiles, then leaves for the nearest corner", () => {
  const game = started();
  const { x, y } = centre(game);
  assert.equal(game.tap(x, y, 800), true);
  assert.equal(game.moon.phase, "celebrating");
  assert.equal(game.caught, 1);

  const expectedCorner = { x: game.moon.x < 0.5 ? 0 : 1, y: game.moon.y < 0.5 ? 0 : 1 };
  assert.deepEqual(game.moon.corner, expectedCorner);

  game.tick(800 + TIMING.celebrating);
  assert.equal(game.moon.phase, "leaving");
});

test("even a tap during the pop-in counts", () => {
  const game = started();
  const { x, y } = centre(game);
  assert.equal(game.tap(x, y, 100), true);
});

test("a near-miss still counts; a far tap does not", () => {
  const game = started(() => 0.5);
  const { x, y } = centre(game);
  const unit = Math.min(VIEW.width, VIEW.height);
  assert.equal(game.tap(x + MOON_RADIUS * unit * 3, y, 500), false);
  assert.equal(game.tap(x + MOON_RADIUS * unit * 1.4, y, 600), true);
});

test("after three seconds untouched the moon gets sad and sinks", () => {
  const game = started();
  game.tick(REACT_MS - 1);
  assert.equal(game.moon.phase, "waiting");
  game.tick(REACT_MS);
  assert.equal(game.moon.phase, "sad");

  const { x, y } = centre(game);
  assert.equal(game.tap(x, y, REACT_MS + 10), false, "too late to catch");

  game.tick(REACT_MS + TIMING.sad);
  assert.equal(game.moon.phase, "sinking");
});

test("it is endless: a new moon follows, somewhere else", () => {
  const game = started();
  const first = game.moon;
  const end = REACT_MS + TIMING.sad + TIMING.sinking + TIMING.gap;
  game.tick(end);
  assert.equal(game.moon.phase, "appearing");
  assert.notEqual(game.moon.id, first.id);
  const jump = Math.hypot(
    (game.moon.x - first.x) * VIEW.width,
    (game.moon.y - first.y) * VIEW.height,
  );
  assert.ok(jump >= MOON_RADIUS * 3 * Math.min(VIEW.width, VIEW.height) - 1e-6);
});

test("a long pause skips ahead to a fresh moon", () => {
  const game = started();
  game.tick(60_000);
  assert.ok(["appearing", "waiting"].includes(game.moon.phase));
});

test("rotates through sky friends, never the same one twice in a row", () => {
  const kinds = ["moon", "sun", "star", "cloud", "earth"];
  const game = new MoonGame(VIEW, seeded(7), kinds);
  game.start(0);
  const cycle = REACT_MS + TIMING.sad + TIMING.sinking + TIMING.gap;
  const seen = [game.moon.kind];
  for (let round = 1; round <= 60; round += 1) {
    game.tick(round * cycle);
    seen.push(game.moon.kind);
  }

  for (let index = 1; index < seen.length; index += 1) {
    assert.notEqual(seen[index], seen[index - 1], `round ${index}`);
  }
  assert.deepEqual(new Set(seen), new Set(kinds), "every friend shows up");
});

test("defaults to the moon alone", () => {
  assert.equal(started().moon.kind, "moon");
});

/** Catches whatever is up, then runs the clock until the next friend. */
function catchAndWait(game, now) {
  const { x, y } = centre(game);
  assert.equal(game.tap(x, y, now), true);
  const next = now + TIMING.celebrating + TIMING.leaving + TIMING.gap;
  game.tick(next);
  return next;
}

test("catching every friend fills the collection and starts the finale", () => {
  const kinds = ["moon", "sun", "star"];
  const game = new MoonGame(VIEW, seeded(3), kinds);
  game.start(0);
  let now = 0;
  while (game.stage === "play") {
    now = catchAndWait(game, now + 100);
  }

  assert.deepEqual(new Set(game.collected), new Set(kinds));
  assert.equal(game.stage, "gathering");
  assert.equal(game.moon, null, "no friend to catch during the finale");
  assert.equal(game.secondsLeft(now), null);
  assert.equal(game.tap(500, 300, now + 10), false);

  game.tick(now + FINALE_MS.gathering);
  assert.equal(game.stage, "farewell");
  game.tick(now + FINALE_MS.gathering + FINALE_MS.farewell);
  assert.equal(game.stage, "done");
});

test("missed friends do not count toward the collection", () => {
  const game = new MoonGame(VIEW, seeded(5), ["moon", "sun"]);
  game.start(0);
  game.tick(REACT_MS + TIMING.sad + TIMING.sinking + TIMING.gap);
  assert.equal(game.collected.size, 0);
  assert.equal(game.stage, "play");
});

test("restart empties the collection and brings a new friend", () => {
  const game = new MoonGame(VIEW, seeded(9), ["moon", "sun"]);
  game.start(0);
  let now = 0;
  while (game.stage === "play") now = catchAndWait(game, now + 100);
  game.tick(now + FINALE_MS.gathering + FINALE_MS.farewell);
  assert.equal(game.stage, "done");

  game.restart(now + 5000);
  assert.equal(game.stage, "play");
  assert.equal(game.collected.size, 0);
  assert.equal(game.moon.phase, "appearing");
});
