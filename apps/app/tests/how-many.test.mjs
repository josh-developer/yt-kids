import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

async function loadHowMany() {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const server = await createServer({
    root,
    configFile: false,
    logLevel: "error",
    server: { middlewareMode: true },
  });

  try {
    return await server.ssrLoadModule("@repo/game-how-many/model");
  } finally {
    await server.close();
  }
}

const { HowManyGame, ANIMALS, NUMBERS, START_MAX, TOP_MAX, SOLVED_PER_STEP, isStarCount } =
  await loadHowMany();

/** Deterministic random, so tests cannot flake. */
function seeded(seed = 7) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 2 ** 32;
    return state / 2 ** 32;
  };
}

function solve(game) {
  assert.equal(game.answer(game.round.count), "correct");
  return game.next();
}

test("the number pad is always 1 to 9", () => {
  assert.deepEqual([...NUMBERS], [1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test("a round starts with 1–3 animals of one kind", () => {
  const game = new HowManyGame(seeded());
  const { round } = game;
  assert.ok(ANIMALS.includes(round.animal));
  assert.ok(round.count >= 1 && round.count <= START_MAX);
  assert.equal(round.solved, false);
  assert.equal(game.stars, 0);
});

test("tapping animals numbers them in tap order, once each", () => {
  const game = new HowManyGame(() => 0.99);
  assert.equal(game.round.count, 3);
  assert.equal(game.countAnimal(2), 1);
  assert.equal(game.countAnimal(0), 2);
  assert.equal(game.countAnimal(2), null);
  assert.equal(game.countAnimal(3), null);
  assert.equal(game.countAnimal(-1), null);
  assert.deepEqual(game.round.counted, [2, 0]);
});

test("a wrong number is remembered and costs nothing", () => {
  const game = new HowManyGame(seeded());
  const wrong = NUMBERS.find((n) => n !== game.round.count);
  assert.equal(game.answer(wrong), "wrong");
  assert.equal(game.answer(wrong), "ignored");
  assert.deepEqual(game.round.wrong, [wrong]);
  assert.equal(game.round.solved, false);
  assert.equal(game.answer(game.round.count), "correct");
  assert.equal(game.stars, 1);
});

test("numbers not on the pad are ignored", () => {
  const game = new HowManyGame(seeded());
  assert.equal(game.answer(0), "ignored");
  assert.equal(game.answer(10), "ignored");
  assert.equal(game.answer(2.5), "ignored");
  assert.equal(game.round.wrong.length, 0);
});

test("the right number solves the round, earns a star, and locks it", () => {
  const game = new HowManyGame(seeded(), 4);
  const { count } = game.round;
  assert.equal(game.answer(count), "correct");
  assert.equal(game.round.solved, true);
  assert.equal(game.stars, 5);
  assert.equal(game.answer(count), "ignored");
  assert.equal(game.countAnimal(0), null);
});

test("next waits for the answer, then brings a fresh animal and count", () => {
  const game = new HowManyGame(seeded());
  const first = game.round;
  assert.equal(game.next(), first);
  game.answer(first.count);
  const second = game.next();
  assert.equal(second.id, first.id + 1);
  assert.notEqual(second.animal, first.animal);
  assert.notEqual(second.count, first.count);
  assert.deepEqual(second.counted, []);
  assert.deepEqual(second.wrong, []);
});

test("groups grow slowly from 3 to at most 9", () => {
  const game = new HowManyGame(seeded(3));
  let seenTop = 0;
  for (let index = 0; index < 120; index += 1) {
    const allowed = Math.min(TOP_MAX, START_MAX + Math.floor(index / SOLVED_PER_STEP));
    assert.ok(game.round.count <= allowed, `round ${index}: ${game.round.count} > ${allowed}`);
    seenTop = Math.max(seenTop, game.round.count);
    solve(game);
  }
  assert.equal(seenTop, TOP_MAX);
  assert.equal(game.maxCount, TOP_MAX);
});

test("only whole, non-negative star counts are restored", () => {
  assert.equal(isStarCount(3), true);
  assert.equal(isStarCount(0), true);
  assert.equal(isStarCount(-1), false);
  assert.equal(isStarCount(1.5), false);
  assert.equal(isStarCount("3"), false);
});
