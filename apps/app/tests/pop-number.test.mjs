import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

async function loadPopNumber() {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const server = await createServer({
    root,
    configFile: false,
    logLevel: "error",
    server: { middlewareMode: true },
  });

  try {
    return await server.ssrLoadModule("@repo/game-pop-number/model");
  } finally {
    await server.close();
  }
}

const { PopNumberGame, COLORS, PER_SCREEN, SEQUENCES } = await loadPopNumber();

/** Deterministic random, so tests cannot flake. */
function seeded(seed = 7) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 2 ** 32;
    return state / 2 ** 32;
  };
}

const labels = (game) => game.balloons.map((balloon) => balloon.label);

test("numbers mode shows 1 to 10 once each, starting at 1", () => {
  const game = new PopNumberGame(seeded());
  assert.deepEqual(
    labels(game).sort((a, b) => Number(a) - Number(b)),
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"],
  );
  assert.equal(game.nextLabel, "1");
  assert.equal(game.done, false);
});

test("the alphabet is A to Z", () => {
  assert.equal(SEQUENCES.letters.length, 26);
  assert.equal(SEQUENCES.letters.join(""), "ABCDEFGHIJKLMNOPQRSTUVWXYZ");
});

test("neighbouring balloons never share a colour", () => {
  const game = new PopNumberGame(seeded(3));
  for (let index = 1; index < game.balloons.length; index += 1) {
    assert.ok(COLORS.includes(game.balloons[index].color));
    assert.notEqual(game.balloons[index].color, game.balloons[index - 1].color);
  }
});

test("only the next balloon pops; others are wrong and change nothing", () => {
  const game = new PopNumberGame(seeded());
  assert.equal(game.tap(2), "wrong");
  assert.equal(game.next, 0);
  assert.equal(game.tap(0), "popped");
  assert.equal(game.isPopped(0), true);
  assert.equal(game.tap(0), "ignored");
  assert.equal(game.tap(9), "wrong");
  assert.equal(game.tap(1), "popped");
  assert.equal(game.nextLabel, "3");
});

test("balloons that are not on screen are ignored", () => {
  const game = new PopNumberGame(seeded());
  for (const value of [-1, 10, 1.5]) {
    assert.equal(game.tap(value), "ignored");
  }
  assert.equal(game.next, 0);
});

test("popping 1 to 10 in order finishes the round, then nothing pops", () => {
  const game = new PopNumberGame(seeded());
  for (let index = 0; index < 10; index += 1) {
    assert.equal(game.done, false);
    assert.equal(game.tap(index), "popped");
  }
  assert.equal(game.done, true);
  assert.equal(game.nextLabel, null);
  assert.equal(game.tap(5), "ignored");
});

test("a found letter's spot gets the next unseen letter; A–J start", () => {
  const game = new PopNumberGame(seeded(), "letters");
  assert.equal(labels(game).sort().join(""), "ABCDEFGHIJ");

  const spotA = game.spotOf(0);
  assert.equal(game.refill(spotA), false, "an unpopped balloon stays");
  assert.equal(game.tap(0), "popped");
  assert.equal(game.refill(spotA), true);
  assert.equal(game.balloons[spotA].label, "K");
  assert.equal(game.refill(spotA), false, "K is not popped yet");

  const left = game.balloons[spotA - 1]?.color;
  const right = game.balloons[spotA + 1]?.color;
  assert.notEqual(game.balloons[spotA].color, left);
  assert.notEqual(game.balloons[spotA].color, right);
});

test("rolling refills carry the child from A all the way to Z", () => {
  const game = new PopNumberGame(seeded(5), "letters");
  for (let index = 0; index < 26; index += 1) {
    assert.ok(game.balloons.length <= PER_SCREEN);
    assert.notEqual(game.spotOf(index), -1, `${SEQUENCES.letters[index]} is on screen`);
    const spot = game.spotOf(index);
    assert.equal(game.tap(index), "popped");
    game.refill(spot);
  }
  assert.equal(game.done, true);
  assert.equal(game.hasMore, false);
});

test("numbers never refill: all ten are there from the start", () => {
  const game = new PopNumberGame(seeded());
  const spot = game.spotOf(0);
  game.tap(0);
  assert.equal(game.hasMore, false);
  assert.equal(game.refill(spot), false);
});

test("restart and a mode change start over in new places", () => {
  const game = new PopNumberGame(seeded());
  const first = labels(game).join();
  for (let index = 0; index < 10; index += 1) {
    game.tap(index);
  }
  game.restart();
  assert.equal(game.next, 0);
  assert.equal(game.done, false);
  assert.equal(game.isPopped(0), false);
  assert.notEqual(labels(game).join(), first);

  game.tap(0);
  game.setMode("letters");
  assert.equal(game.mode, "letters");
  assert.equal(game.nextLabel, "A");
  assert.equal(game.balloons.length, PER_SCREEN);
});
