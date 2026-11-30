import type { AppLocale } from "@repo/internationalization/routing";
import type { AppView } from "@/shared/lib/routing/app-routes";
import type { Theme } from "@/shared/lib/platform";
import { VideoSearchField } from "@/features/video-search";
import { BrandButton } from "./brand-button";
import { GamesButton } from "./games-button";
import { SettingsMenu } from "./settings-menu";
import styles from "./top-bar.module.css";

export function TopBar({
  homeQuery,
  isHidden,
  nextLocale,
  theme,
  view,
  onHome,
  onHomeQueryChange,
  onGames,
  onLocaleSwitch,
  onSearchSubmit,
  onSettings,
  onThemeToggle,
}: {
  homeQuery: string;
  isHidden: boolean;
  nextLocale: AppLocale;
  theme: Theme;
  view: AppView;
  onHome: () => void;
  onHomeQueryChange: (value: string) => void;
  onGames: () => void;
  onLocaleSwitch: () => void;
  onSearchSubmit: () => void;
  onSettings: () => void;
  onThemeToggle: () => void;
}) {
  return (
    <header className={`${styles.topbar} ${isHidden ? styles.topbarHidden : ""}`}>
      <BrandButton onClick={onHome} />

      <div className={styles.topSearchSlot}>
        <VideoSearchField
          query={homeQuery}
          onQueryChange={onHomeQueryChange}
          onSubmit={onSearchSubmit}
        />
      </div>

      <div className={styles.topActions}>
        <GamesButton
          isActive={view === "games" || view === "game"}
          onClick={onGames}
        />
        <SettingsMenu
          isSettingsView={view === "settings"}
          nextLocale={nextLocale}
          theme={theme}
          onLocaleSwitch={onLocaleSwitch}
          onSettings={onSettings}
          onThemeToggle={onThemeToggle}
        />
      </div>
    </header>
  );
}
