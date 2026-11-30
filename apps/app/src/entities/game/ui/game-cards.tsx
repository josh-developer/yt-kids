import { useMessages, useTranslations } from "next-intl";
import type { GameId } from "@/shared/config/games";
import type { GameEntry } from "../model/game-registry";
import styles from "./game-cards.module.css";

/** A grid of game cards: the Games page, and the games found by a search. */
export function GameCards({
  games,
  onOpenGame,
}: {
  games: readonly GameEntry[];
  onOpenGame: (id: GameId) => void;
}) {
  const t = useTranslations("Games");
  const messages = useMessages().Games;

  return (
    <ul className={styles.grid}>
      {games.map((game) => {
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
  );
}
