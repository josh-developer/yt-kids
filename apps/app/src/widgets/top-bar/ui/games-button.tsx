import { Gamepad2 } from "lucide-react";
import { useTranslations } from "next-intl";
import styles from "./games-button.module.css";

/**
 * The one control in the bar that is for the child, so it is the one that
 * looks like a toy: a sunny pill with a wiggling gamepad and a twinkle.
 */
export function GamesButton({
  isActive,
  onClick,
}: {
  isActive: boolean;
  onClick: () => void;
}) {
  const t = useTranslations("TopBar");

  return (
    <button
      className={`${styles.games} ${isActive ? styles.active : ""}`.trim()}
      type="button"
      data-toy
      aria-label={t("games")}
      aria-current={isActive ? "page" : undefined}
      onClick={onClick}
    >
      <span className={styles.icon} aria-hidden="true">
        <Gamepad2 size={20} strokeWidth={2.5} />
      </span>
      <span className={styles.label}>{t("games")}</span>
      <span className={`${styles.spark} ${styles.sparkOne}`} aria-hidden="true" />
      <span className={`${styles.spark} ${styles.sparkTwo}`} aria-hidden="true" />
    </button>
  );
}
