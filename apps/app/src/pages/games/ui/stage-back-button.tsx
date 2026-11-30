import { ArrowLeft } from "lucide-react";
import styles from "./stage-back-button.module.css";

/**
 * The back button of a full-screen game, which has no header: a translucent
 * circle in the top-left corner, level with the game's own sound button.
 */
export function StageBackButton({
  label,
  onBack,
}: {
  label: string;
  onBack: () => void;
}) {
  return (
    <button
      className={styles.button}
      type="button"
      aria-label={label}
      // Inside a tap-anywhere game, pressing back must not also count as a tap.
      onPointerDown={(event) => event.stopPropagation()}
      onClick={onBack}
    >
      <ArrowLeft size={20} />
    </button>
  );
}
