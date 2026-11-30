import { useEffect, useMemo, useRef, useState } from "react";
import {
  GameStore,
  SoundToggle,
  useSound,
  type GameProps,
} from "@repo/game-kit";
import type { MemoryMatchLabels } from "../labels";
import { MemoryBoard, SIZES, type Size } from "../model/memory-board";
import styles from "./memory-match.module.css";
import { memorySounds } from "./memory-sounds";

/** How long a mismatched pair stays up before turning back down. */
const MISMATCH_MS = 900;
/** Lets the last pair finish flipping before the celebration covers it. */
const WIN_DELAY_MS = 550;
const SIZE_OPTIONS: readonly Size[] = ["easy", "medium", "hard"];

type BestMoves = Partial<Record<Size, number>>;

export function MemoryMatch({ labels, storage }: GameProps<MemoryMatchLabels>) {
  const store = useMemo(() => new GameStore(storage, "memory-match"), [storage]);
  const sound = useSound(storage);
  const [size, setSize] = useState<Size>(
    () => store.readJson("size", isSize) ?? "medium",
  );
  const [board, setBoard] = useState(() => MemoryBoard.deal(size));
  const [best, setBest] = useState<BestMoves>(
    () => store.readJson("best", isBestMoves) ?? {},
  );
  const [hasWon, setHasWon] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);
  // Two fingers can tap two cards inside one frame; each flip must build on
  // the one before it, not on the board this render happened to see.
  const boardRef = useRef(board);
  useEffect(() => {
    boardRef.current = board;
  }, [board]);

  useEffect(() => {
    store.writeJson("size", size);
  }, [size, store]);

  useEffect(() => {
    if (board.open.length !== 2) {
      return;
    }

    const timer = window.setTimeout(
      () => {
        const hidden = boardRef.current.hideMismatch();
        boardRef.current = hidden;
        setBoard(hidden);
      },
      MISMATCH_MS,
    );
    return () => window.clearTimeout(timer);
  }, [board]);

  useEffect(() => {
    if (!board.isComplete) {
      return;
    }

    const timer = window.setTimeout(() => setHasWon(true), WIN_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [board]);

  function flip(index: number) {
    const { board: next, outcome } = boardRef.current.flip(index);
    if (outcome === "ignored") {
      return;
    }

    boardRef.current = next;
    setBoard(next);

    if (next.isComplete) {
      // The match ding first, the fanfare as the last pair settles.
      memorySounds.match(sound.synth);
      window.setTimeout(() => memorySounds.win(sound.synth), 380);
    } else if (outcome === "match") {
      memorySounds.match(sound.synth);
    } else if (outcome === "mismatch") {
      memorySounds.flip(sound.synth);
      window.setTimeout(() => memorySounds.mismatch(sound.synth), 260);
    } else {
      memorySounds.flip(sound.synth);
    }
    if (next.isComplete) {
      const previous = best[next.size];
      const beaten = previous === undefined || next.moves < previous;
      setIsNewBest(beaten);
      if (beaten) {
        const updated = { ...best, [next.size]: next.moves };
        setBest(updated);
        store.writeJson("best", updated);
      }
    }
  }

  function deal(nextSize: Size = size) {
    const fresh = MemoryBoard.deal(nextSize);
    boardRef.current = fresh;
    setSize(nextSize);
    setBoard(fresh);
    setHasWon(false);
    setIsNewBest(false);
  }

  const { columns, rows } = SIZES[board.size];

  return (
    <div className={styles.game} style={{ "--columns": columns, "--rows": rows }}>
      <div className={styles.header}>
        <div className={styles.scores}>
          <ScoreBox label={labels.moves} value={board.moves} />
          <ScoreBox label={labels.best} value={best[board.size] ?? "–"} />
        </div>
        <div className={styles.sizes} role="radiogroup" aria-label={labels.size}>
          {SIZE_OPTIONS.map((option) => (
            <button
              key={option}
              className={styles.sizeOption}
              type="button"
              role="radio"
              aria-checked={size === option}
              onClick={() => deal(option)}
            >
              {labels[option]}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.board}>
        {board.cards.map((card, index) => {
          const isFaceUp = board.isFaceUp(index);
          return (
            <button
              key={`${board.size}-${card.id}`}
              className={styles.card}
              type="button"
              data-face-up={isFaceUp ? "" : undefined}
              data-matched={card.isMatched ? "" : undefined}
              aria-label={isFaceUp ? card.face : labels.hiddenCard}
              onClick={() => flip(index)}
            >
              <span className={styles.inner}>
                <span className={styles.back} aria-hidden="true">
                  ⭐
                </span>
                <span className={styles.front} aria-hidden="true">
                  {card.face}
                </span>
              </span>
            </button>
          );
        })}

        {hasWon ? (
          <div className={styles.overlay}>
            <p className={styles.overlayEmoji} aria-hidden="true">
              🎉
            </p>
            <p className={styles.overlayTitle}>{labels.youWin}</p>
            <p className={styles.overlayScore}>
              {isNewBest ? "🏆 " : ""}
              {labels.moves}: {board.moves}
            </p>
            <button className={styles.primaryButton} type="button" onClick={() => deal()}>
              {labels.playAgain}
            </button>
          </div>
        ) : null}
      </div>

      <SoundToggle isOn={sound.isOn} labels={labels} onToggle={sound.toggle} />

      <div className={styles.footer}>
        <p className={styles.howTo}>{labels.howToPlay}</p>
        <button className={styles.secondaryButton} type="button" onClick={() => deal()}>
          {labels.newGame}
        </button>
      </div>
    </div>
  );
}

function ScoreBox({ label, value }: { label: string; value: number | string }) {
  return (
    <div className={styles.scoreBox}>
      <span className={styles.scoreLabel}>{label}</span>
      <span className={styles.scoreValue}>{value}</span>
    </div>
  );
}

function isSize(value: unknown): value is Size {
  return value === "easy" || value === "medium" || value === "hard";
}

function isBestMoves(value: unknown): value is BestMoves {
  return (
    typeof value === "object" &&
    value !== null &&
    Object.entries(value).every(
      ([key, moves]) => isSize(key) && Number.isInteger(moves) && moves > 0,
    )
  );
}
