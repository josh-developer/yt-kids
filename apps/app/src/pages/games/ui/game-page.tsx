import { ArrowLeft } from "lucide-react";
import { useMessages, useTranslations } from "next-intl";
import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createBrowserStore } from "@/shared/lib/storage/key-value-store";
import type { GameId } from "@/shared/config/games";
import { IconButton } from "@/shared/ui/icon-button";
import { findGame } from "../model/game-registry";
import { HoldToExitButton } from "./hold-to-exit-button";
import styles from "./game-page.module.css";

/**
 * Full-screen stage for one game. The game's package is fetched on demand, so
 * the stage shows a loading state first and a retry if the download fails.
 */
export function GamePage({
  gameId,
  onBack,
}: {
  gameId: GameId;
  onBack: () => void;
}) {
  const t = useTranslations("Games");
  const game = findGame(gameId);
  const labels = game.labels(useMessages().Games);
  const storage = useMemo(() => createBrowserStore(), []);
  const [attempt, setAttempt] = useState(0);
  // Games read saved progress from localStorage on their first render, so
  // they mount on the client only; the server renders the stage's frame.
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setIsMounted(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const isImmersive = game.layout === "immersive";

  // Escape always leaves: a parent at a keyboard needs no hold.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onBack();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onBack]);

  const loading = <p className={styles.status}>{t("loading")}</p>;

  return (
    <div
      className={styles.stage}
      data-game={gameId}
      data-layout={game.layout}
    >
      {isImmersive ? (
        <HoldToExitButton label={t("holdToExit")} onExit={onBack} />
      ) : (
        <header className={styles.header}>
          <IconButton label={t("back")} onClick={onBack}>
            <ArrowLeft size={20} />
          </IconButton>
          <h1 className={styles.title}>{labels.title}</h1>
        </header>
      )}

      <div className={styles.body}>
        {isMounted ? (
          <LoadBoundary
            key={`${gameId}:${attempt}`}
            fallback={
              <div className={styles.status}>
                <p>{t("loadFailed")}</p>
                <button
                  className={styles.retry}
                  type="button"
                  onClick={() => setAttempt((value) => value + 1)}
                >
                  {t("retry")}
                </button>
              </div>
            }
          >
            <Suspense fallback={loading}>
              <game.Component labels={labels} storage={storage} />
            </Suspense>
          </LoadBoundary>
        ) : (
          loading
        )}
      </div>
    </div>
  );
}

class LoadBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
