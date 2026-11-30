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
    return await server.ssrLoadModule("@repo/game-number-merge/model");
  } finally {
    await server.close();
  }
}

const { MergeBoard, WIN_VALUE } = await loadBoard();

function boardOf(rows, score = 0) {
  const tiles = [];
  rows.forEach((row, rowIndex) =>
    row.forEach((value, col) => {
      if (value) tiles.push({ value, row: rowIndex, col });
    }),
  );
  return MergeBoard.fromSaved({ tiles, score, hasWon: false });
}

function grid(board) {
  const rows = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  for (const tile of board.tiles) rows[tile.row][tile.col] = tile.value;
  return rows;
}

test("starts with two tiles", () => {
  assert.equal(MergeBoard.start().tiles.length, 2);
});

test("slides and merges each pair once per move", () => {
  const board = boardOf([
    [2, 2, 2, 2],
    [4, 0, 4, 8],
    [2, 2, 4, 0],
    [0, 0, 0, 0],
  ]);
  const { board: next, gained, moved, absorbed } = board.move("left");

  assert.equal(moved, true);
  assert.deepEqual(grid(next), [
    [4, 4, 0, 0],
    [8, 8, 0, 0],
    [4, 4, 0, 0],
    [0, 0, 0, 0],
  ]);
  assert.equal(gained, 4 + 4 + 8 + 4);
  assert.equal(next.score, 20);
  assert.equal(absorbed.length, 4);
});

test("merges toward the edge it slides to", () => {
  const board = boardOf([[2, 2, 2, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
  assert.deepEqual(grid(board.move("right").board)[0], [0, 0, 2, 4]);

  const column = boardOf([[2, 0, 0, 0], [2, 0, 0, 0], [4, 0, 0, 0], [0, 0, 0, 0]]);
  assert.deepEqual(
    grid(column.move("down").board).map((row) => row[0]),
    [0, 0, 4, 4],
  );
});

test("a move that changes nothing does not spawn", () => {
  const board = boardOf([[2, 4, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
  const result = board.moveAndSpawn("left");
  assert.equal(result.moved, false);
  assert.equal(result.board, board);
});

test("detects a board with no moves left", () => {
  const stuck = boardOf([
    [2, 4, 2, 4],
    [4, 2, 4, 2],
    [2, 4, 2, 4],
    [4, 2, 4, 2],
  ]);
  assert.equal(stuck.canMove(), false);
  assert.equal(boardOf([[2, 2, 4, 8], [4, 8, 16, 32], [2, 4, 2, 4], [4, 2, 4, 2]]).canMove(), true);
});

test("flags the win once a tile reaches the goal", () => {
  const half = WIN_VALUE / 2;
  const board = boardOf([[half, half, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
  assert.equal(board.move("left").board.hasWon, true);
});

test("round-trips through storage and rejects broken saves", () => {
  const board = MergeBoard.start();
  const restored = MergeBoard.fromSaved(JSON.parse(JSON.stringify(board.toSaved())));
  assert.deepEqual(grid(restored), grid(board));
  assert.equal(MergeBoard.fromSaved({ tiles: [{ value: 3, row: 0, col: 0 }], score: 0, hasWon: false }), null);
  assert.equal(MergeBoard.fromSaved("nope"), null);
});
