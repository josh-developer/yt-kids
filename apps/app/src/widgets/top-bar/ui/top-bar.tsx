import { Gamepad2, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import type { AppLocale } from "@repo/internationalization/routing";
import type { AppView } from "@/shared/lib/routing/app-routes";
import type { Theme } from "@/shared/lib/platform";
import { IconButton } from "@/shared/ui/icon-button";
import { LocaleSwitchButton } from "@/features/locale-switch";
import { ThemeToggleButton } from "@/features/theme-toggle";
import { VideoSearchField } from "@/features/video-search";
import { BrandButton } from "./brand-button";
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
  const t = useTranslations("TopBar");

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
        <IconButton
          label={t("games")}
          isActive={view === "games" || view === "game"}
          onClick={onGames}
        >
          <Gamepad2 size={20} />
        </IconButton>
        <ThemeToggleButton theme={theme} onToggle={onThemeToggle} />
        <IconButton
          label={t("parentSettings")}
          isActive={view === "settings"}
          onClick={onSettings}
        >
          <Plus size={19} />
        </IconButton>
        <LocaleSwitchButton nextLocale={nextLocale} onSwitch={onLocaleSwitch} />
      </div>
    </header>
  );
}
