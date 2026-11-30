import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

async function loadBoard() {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const server = await createServer({
    root,
    configFile: false,
    logLevel: "error",
    server: { middlewareMode: true },
  });

  try {
    return await server.ssrLoadModule("@repo/game-memory-match/model");
  } finally {
    await server.close();
  }
}

const { MemoryBoard, SIZES } = await loadBoard();

function pairOf(board, index) {
  return board.cards.findIndex(
    (card, at) => at !== index && card.face === board.cards[index].face,
  );
}

function notPairOf(board, index) {
  return board.cards.findIndex(
    (card, at) => at !== index && card.face !== board.cards[index].face,
  );
}

test("deals every size as complete pairs", () => {
  for (const [size, { columns, rows }] of Object.entries(SIZES)) {
    const board = MemoryBoard.deal(size);
    assert.equal(board.cards.length, columns * rows);
    const counts = new Map();
    for (const card of board.cards) counts.set(card.face, (counts.get(card.face) ?? 0) + 1);
    assert.ok([...counts.values()].every((count) => count === 2), size);
  }
});

test("a matching pair stays face up and counts one move", () => {
  let board = MemoryBoard.deal("easy");
  ({ board } = board.flip(0));
  const { board: next, outcome } = board.flip(pairOf(board, 0));
  assert.equal(outcome, "match");
  assert.equal(next.moves, 1);
  assert.ok(next.isFaceUp(0));
  assert.deepEqual(next.open, []);
});

test("a mismatch shows both, then hides them", () => {
  let board = MemoryBoard.deal("easy");
  ({ board } = board.flip(0));
  const other = notPairOf(board, 0);
  const { board: next, outcome } = board.flip(other);
  assert.equal(outcome, "mismatch");
  assert.ok(next.isFaceUp(0) && next.isFaceUp(other));
  const hidden = next.hideMismatch();
  assert.ok(!hidden.isFaceUp(0) && !hidden.isFaceUp(other));
});

test("tapping a third card turns the mismatch down at once", () => {
  let board = MemoryBoard.deal("medium");
  ({ board } = board.flip(0));
  const other = notPairOf(board, 0);
  ({ board } = board.flip(other));
  const third = board.cards.findIndex((_, at) => at !== 0 && at !== other);
  const { board: next, outcome } = board.flip(third);
  assert.equal(outcome, "first");
  assert.deepEqual(next.open, [third]);
});

test("taps on open or matched cards are ignored", () => {
  let board = MemoryBoard.deal("easy");
  ({ board } = board.flip(0));
  assert.equal(board.flip(0).outcome, "ignored");
  ({ board } = board.flip(pairOf(board, 0)));
  assert.equal(board.flip(0).outcome, "ignored");
});

test("finishing every pair completes the board", () => {
  let board = MemoryBoard.deal("easy");
  for (let index = 0; index < board.cards.length; index += 1) {
    if (board.cards[index].isMatched) continue;
    ({ board } = board.flip(index));
    ({ board } = board.flip(pairOf(board, index)));
  }
  assert.equal(board.isComplete, true);
  assert.equal(board.moves, 3);
});
