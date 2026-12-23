import { useTranslations } from "next-intl";
import styles from "./top-bar.module.css";

export function BrandButton({ onClick }: { onClick: () => void }) {
  const t = useTranslations("TopBar");

  return (
    <button
      className={styles.brand}
      type="button"
      onClick={onClick}
      aria-label={t("goHome")}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={styles.brandMark}
        src="/brand-mascot-header.png"
        alt=""
        aria-hidden="true"
      />
      <span className={styles.brandName} aria-label="Mitti Play">
        <span className={styles.brandMitti} aria-hidden="true">Mitti</span>
        <span className={styles.brandPlay} aria-hidden="true">Play</span>
      </span>
    </button>
  );
}
