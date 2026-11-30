import styles from "./sound-toggle.module.css";

/**
 * Mute button pinned to the screen's top-right corner, level with the stage's
 * back button. "glass" suits a dark full-screen game; "solid" a framed one.
 */
export function SoundToggle({
  isOn,
  onToggle,
  labels,
  variant = "solid",
}: {
  isOn: boolean;
  onToggle: () => void;
  labels: { soundOn: string; soundOff: string };
  variant?: "solid" | "glass";
}) {
  return (
    <button
      className={styles.toggle}
      data-variant={variant}
      type="button"
      aria-label={isOn ? labels.soundOff : labels.soundOn}
      aria-pressed={!isOn}
      // Inside a tap-anywhere game, the toggle must not count as a tap.
      onPointerDown={(event) => event.stopPropagation()}
      onClick={onToggle}
    >
      <span aria-hidden="true">{isOn ? "🔊" : "🔇"}</span>
    </button>
  );
}
