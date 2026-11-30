import { Plus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { GameId } from "@/shared/config/games";
import { GameCards, type GameEntry } from "@/entities/game";
import type { Video } from "@/entities/video";
import { VideoGrid } from "@/widgets/video-grid";
import primitives from "@/shared/ui/primitives.module.css";
import styles from "./home-page.module.css";

export function HomePage({
  query,
  videos,
  games,
  onOpenVideo,
  onOpenGame,
  onSettings,
}: {
  /** The active search, trimmed; empty on the plain home feed. */
  query: string;
  videos: Video[];
  /** Games matching `query`; only shown while searching. */
  games: readonly GameEntry[];
  onOpenVideo: (video: Video) => void;
  onOpenGame: (id: GameId) => void;
  onSettings: () => void;
}) {
  const t = useTranslations("Home");
  const tPrivacy = useTranslations("Privacy");
  const locale = useLocale();

  // A plain anchor on purpose: the privacy page lives outside the client
  // shell (app stores need a static, public URL), so this is a real
  // navigation rather than an in-app route.
  const privacyFooter = (
    <footer className={styles.privacyFooter}>
      <a href={`/${locale}/privacy`}>{tPrivacy("title")}</a>
    </footer>
  );

  // A search looks in both places, so its results come in two sections.
  // Games go first: there are few of them, and the video list below them
  // can scroll on for a long time.
  if (query) {
    return (
      <>
        <section className={styles.section} aria-labelledby="search-games">
          <h2 id="search-games" className={styles.sectionTitle}>
            {t("gamesTitle")}
          </h2>
          {games.length > 0 ? (
            <GameCards games={games} onOpenGame={onOpenGame} />
          ) : (
            <p className={styles.noResults}>{t("noGamesFound")}</p>
          )}
        </section>

        <section className={styles.section} aria-labelledby="search-videos">
          <h2 id="search-videos" className={styles.sectionTitle}>
            {t("videosTitle")}
          </h2>
          {videos.length > 0 ? (
            <VideoGrid videos={videos} onOpenVideo={onOpenVideo} />
          ) : (
            <p className={styles.noResults}>{t("noVideosFound")}</p>
          )}
        </section>
        {privacyFooter}
      </>
    );
  }

  if (videos.length === 0) {
    return (
      <div className={primitives.emptyState}>
        <div>
          <h2>{t("emptyTitle")}</h2>
          <p className={primitives.muted}>{t("emptyBody")}</p>
          <button
            className={primitives.primaryButton}
            type="button"
            onClick={onSettings}
            data-tooltip={t("openSettings")}
          >
            <Plus size={18} />
            {t("openSettings")}
          </button>
          {privacyFooter}
        </div>
      </div>
    );
  }

  return (
    <>
      <VideoGrid videos={videos} onOpenVideo={onOpenVideo} />
      {privacyFooter}
    </>
  );
}
