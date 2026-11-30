import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import styles from "./hold-to-exit-button.module.css";

const HOLD_MS = 1000;

/**
 * A back button a toddler cannot trigger by accident: it only fires after a
 * steady press of `HOLD_MS`, with a ring filling up to show progress. Letting
 * go early cancels.
 */
export function HoldToExitButton({
  label,
  onExit,
}: {
  label: string;
  onExit: () => void;
}) {
  const [isHolding, setIsHolding] = useState(false);
  const timerRef = useRef<number | null>(null);

  function cancel() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsHolding(false);
  }

  useEffect(() => cancel, []);

  return (
    <button
      className={styles.button}
      type="button"
      aria-label={label}
      data-holding={isHolding ? "" : undefined}
      style={{ "--hold-ms": `${HOLD_MS}ms` }}
      onPointerDown={(event) => {
        event.stopPropagation();
        try {
          // Keeps the hold alive if a finger wobbles off the button.
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // The pointer is already gone; the hold simply ends on release.
        }
        setIsHolding(true);
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          setIsHolding(false);
          onExit();
        }, HOLD_MS);
      }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onContextMenu={(event) => event.preventDefault()}
    >
      <svg className={styles.ring} viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" />
      </svg>
      <ArrowLeft size={20} />
    </button>
  );
}
