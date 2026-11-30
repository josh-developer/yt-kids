import { useMessages, useTranslations } from "next-intl";
import type { GameId } from "@/shared/config/games";
import { GAME_LIST } from "../model/game-registry";
import styles from "./games-page.module.css";

export function GamesPage({ onOpenGame }: { onOpenGame: (id: GameId) => void }) {
  const t = useTranslations("Games");
  const messages = useMessages().Games;

  return (
    <div className={styles.page}>
      <header className={styles.intro}>
        <h1>{t("title")}</h1>
        <p>{t("subtitle")}</p>
      </header>

      <ul className={styles.grid}>
        {GAME_LIST.map((game) => {
          const labels = game.labels(messages);
          return (
            <li key={game.id}>
              <button
                className={styles.card}
                type="button"
                style={{ "--accent": game.accent }}
                onClick={() => onOpenGame(game.id)}
                // Warm the chunk on hover/press so it is usually ready on tap.
                onPointerEnter={() => void game.preload().catch(() => {})}
                onFocus={() => void game.preload().catch(() => {})}
              >
                <span className={styles.emoji} aria-hidden="true">
                  {game.emoji}
                </span>
                <span
                  className={styles.age}
                  aria-label={t("ageLabel", { age: game.minAge })}
                >
                  {t("age", { age: game.minAge })}
                </span>
                <span className={styles.title}>{labels.title}</span>
                <span className={styles.description}>{labels.description}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
