import { useEffect, useMemo, useRef, useState } from "react";
import {
  GameStore,
  useDirectionInput,
  type Direction,
  type GameProps,
} from "@repo/game-kit";
import type { NumberMergeLabels } from "../labels";
import { BOARD_SIZE, MergeBoard, type Tile } from "../model/merge-board";
import styles from "./number-merge.module.css";

/**
 * How long a tile takes to slide. Slow enough for a child to follow where each
 * number went; the board passes it to the CSS so the new-tile and merge pops
 * still land the moment the slide ends.
 */
const SLIDE_MS = 200;

type Overlay = "none" | "won" | "lost";

export function NumberMerge({ labels, storage }: GameProps<NumberMergeLabels>) {
  const store = useMemo(() => new GameStore(storage, "number-merge"), [storage]);
  const [board, setBoard] = useState(
    () => MergeBoard.fromSaved(store.readJson("board", isObject)) ?? MergeBoard.start(),
  );
  const [best, setBest] = useState(() => store.readBest());
  // Tiles swallowed by a merge stay drawn under the survivor for one slide.
  const [absorbed, setAbsorbed] = useState<readonly Tile[]>([]);
  const [overlay, setOverlay] = useState<Overlay>(() =>
    board.canMove() ? "none" : "lost",
  );
  const [hasSeenWin, setHasSeenWin] = useState(board.hasWon);
  const boardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    store.writeJson("board", board.toSaved());
  }, [board, store]);

  useEffect(() => {
    if (absorbed.length === 0) {
      return;
    }

    const timer = window.setTimeout(() => setAbsorbed([]), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [absorbed]);

  function handleDirection(direction: Direction) {
    if (overlay !== "none") {
      return;
    }

    const result = board.moveAndSpawn(direction);
    if (!result.moved) {
      return;
    }

    setBoard(result.board);
    setAbsorbed(result.absorbed);
    setBest(store.submitScore(result.board.score));

    if (result.board.hasWon && !hasSeenWin) {
      setHasSeenWin(true);
      setOverlay("won");
    } else if (!result.board.canMove()) {
      setOverlay("lost");
    }
  }

  useDirectionInput(boardRef, handleDirection);

  function newGame() {
    setBoard(MergeBoard.start());
    setAbsorbed([]);
    setHasSeenWin(false);
    setOverlay("none");
  }

  return (
    <div className={styles.game}>
      <div className={styles.header}>
        <div className={styles.scores}>
          <ScoreBox label={labels.score} value={board.score} />
          <ScoreBox label={labels.best} value={best} />
        </div>
        <button className={styles.newGame} type="button" onClick={newGame}>
          {labels.newGame}
        </button>
      </div>

      <div
        ref={boardRef}
        className={styles.board}
        style={{ "--size": BOARD_SIZE, "--slide": `${SLIDE_MS}ms` }}
        role="grid"
        aria-label={labels.title}
      >
        {Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, index) => (
          <div key={index} className={styles.cell} />
        ))}

        {absorbed.map((tile) => (
          <TileView key={`absorbed-${tile.id}`} tile={tile} isAbsorbed />
        ))}
        {board.tiles.map((tile) => (
          <TileView key={tile.id} tile={tile} />
        ))}

        {overlay !== "none" ? (
          <div className={styles.overlay} data-kind={overlay}>
            <p className={styles.overlayTitle}>
              {overlay === "won" ? labels.youWin : labels.gameOver}
            </p>
            <div className={styles.overlayActions}>
              {overlay === "won" ? (
                <button
                  className={styles.newGame}
                  type="button"
                  onClick={() => setOverlay("none")}
                >
                  {labels.keepPlaying}
                </button>
              ) : null}
              <button className={styles.newGame} type="button" onClick={newGame}>
                {overlay === "won" ? labels.newGame : labels.tryAgain}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <p className={styles.howTo}>{labels.howToPlay}</p>
    </div>
  );
}

function ScoreBox({ label, value }: { label: string; value: number }) {
  return (
    <div className={styles.scoreBox}>
      <span className={styles.scoreLabel}>{label}</span>
      <span className={styles.scoreValue}>{value}</span>
    </div>
  );
}

function TileView({ tile, isAbsorbed = false }: { tile: Tile; isAbsorbed?: boolean }) {
  return (
    <div
      className={styles.tile}
      data-value={tile.value > 2048 ? "super" : tile.value}
      data-digits={String(tile.value).length}
      data-new={tile.isNew ? "" : undefined}
      data-merged={tile.isMerged ? "" : undefined}
      data-absorbed={isAbsorbed ? "" : undefined}
      style={{ "--row": tile.row, "--col": tile.col }}
    >
      {/* Its own element so the pop animation does not fight the slide. */}
      <span className={styles.tileFace}>{tile.value}</span>
    </div>
  );
}

function isObject(value: unknown): value is object {
  return typeof value === "object" && value !== null;
}
