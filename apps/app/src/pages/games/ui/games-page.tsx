import { useTranslations } from "next-intl";
import type { GameId } from "@/shared/config/games";
import { GAME_LIST, GameCards } from "@/entities/game";
import styles from "./games-page.module.css";

export function GamesPage({ onOpenGame }: { onOpenGame: (id: GameId) => void }) {
  const t = useTranslations("Games");

  return (
    <div className={styles.page}>
      <header className={styles.intro}>
        <h1>{t("title")}</h1>
        <p>{t("subtitle")}</p>
      </header>

      <GameCards games={GAME_LIST} onOpenGame={onOpenGame} />
    </div>
  );
}
