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

const { PopNumberGame, COLORS, PER_SCREEN, SEQUENCES, isMode } = await loadPopNumber();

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
  assert.equal(game.screenCleared, false);
  assert.equal(game.nextLabel, null);
  assert.equal(game.tap(5), "ignored");
});

test("letters come ten at a time, A–J, K–T, then U–Z", () => {
  const game = new PopNumberGame(seeded(), "letters");
  const screens = [];
  while (!game.done) {
    assert.ok(game.balloons.length <= PER_SCREEN);
    screens.push(labels(game).sort().join(""));
    for (const balloon of [...game.balloons].sort((a, b) => a.index - b.index)) {
      assert.equal(game.tap(balloon.index), "popped");
    }
    if (!game.done) {
      assert.equal(game.screenCleared, true);
      assert.equal(game.tap(game.next), "ignored");
      game.nextScreen();
    }
  }
  assert.deepEqual(screens, ["ABCDEFGHIJ", "KLMNOPQRST", "UVWXYZ"]);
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

test("only known modes are restored", () => {
  assert.equal(isMode("numbers"), true);
  assert.equal(isMode("letters"), true);
  assert.equal(isMode("colors"), false);
  assert.equal(isMode(undefined), false);
});
