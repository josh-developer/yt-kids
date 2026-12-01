import { useEffect, useRef } from "react";
import styles from "./leave-game-dialog.module.css";

/**
 * Asks before leaving a game, so a stray tap from a small child doesn't throw
 * the round away. The safe answer is the big coloured button and has focus.
 */
export function LeaveGameDialog({
  title,
  confirmLabel,
  stayLabel,
  onConfirm,
  onStay,
}: {
  title: string;
  confirmLabel: string;
  stayLabel: string;
  onConfirm: () => void;
  onStay: () => void;
}) {
  const stayRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    stayRef.current?.focus();
  }, []);

  return (
    <div
      className={styles.overlay}
      role="presentation"
      // Inside a tap-anywhere game, nothing here may also count as a tap.
      onPointerDown={(event) => event.stopPropagation()}
    >
      <div
        className={styles.panel}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="leave-game-title"
      >
        <h2 id="leave-game-title" className={styles.title}>
          {title}
        </h2>
        <button
          ref={stayRef}
          className={styles.stay}
          type="button"
          onClick={onStay}
        >
          {stayLabel}
        </button>
        <button className={styles.exit} type="button" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </div>
  );
}
