import { Download, Languages, Moon, Plus, Settings, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { AppLocale } from "@repo/internationalization/routing";
import type { Theme } from "@/shared/lib/platform";
import { useOutsidePointerDown } from "@/shared/lib/use-outside-pointer-down";
import { IconButton } from "@/shared/ui/icon-button";
import { InstallHelpDialog, useAppInstall } from "@/features/app-install";
import styles from "./settings-menu.module.css";

/**
 * The grown-up controls — video settings, language, theme, and getting the
 * app onto the device — folded behind one gear so the bar keeps room for
 * what a child reaches for.
 *
 * The install state lives here rather than in the menu body: this component
 * is always mounted, so it never misses the browser's one install offer, and
 * the help dialog outlives the menu closing behind it.
 */
export function SettingsMenu({
  isSettingsView,
  nextLocale,
  theme,
  onLocaleSwitch,
  onSettings,
  onThemeToggle,
}: {
  isSettingsView: boolean;
  nextLocale: AppLocale;
  theme: Theme;
  onLocaleSwitch: () => void;
  onSettings: () => void;
  onThemeToggle: () => void;
}) {
  const t = useTranslations("TopBar");
  const tLocale = useTranslations("LocaleSwitcher");
  const tInstall = useTranslations("Install");
  const { method, target, install } = useAppInstall();
  const [isOpen, setIsOpen] = useState(false);
  const [isInstallHelpOpen, setIsInstallHelpOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setIsOpen(false), []);
  const canInstall = method !== "installed";

  useOutsidePointerDown(rootRef, close, isOpen);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <div className={styles.root} ref={rootRef}>
      <IconButton
        label={t("settings")}
        tooltip={isOpen ? null : t("settings")}
        tooltipAlign="end"
        isActive={isOpen || isSettingsView}
        isExpanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        <Settings size={20} />
        {/* The download lives in here now, so the gear says there is one. */}
        {canInstall && !isOpen ? <span className={styles.installDot} aria-hidden="true" /> : null}
      </IconButton>

      {isOpen ? (
        <div className={styles.menu} role="menu" aria-label={t("settings")}>
          <MenuItem
            icon={<Plus size={18} />}
            label={t("parentSettings")}
            onSelect={() => {
              close();
              onSettings();
            }}
          />
          <MenuItem
            icon={<Languages size={18} />}
            label={tLocale("name", { locale: nextLocale })}
            badge={tLocale("short", { locale: nextLocale })}
            onSelect={() => {
              close();
              onLocaleSwitch();
            }}
          />
          {/* Stays open so the new theme can be seen and flipped back. */}
          <MenuItem
            icon={theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            label={theme === "dark" ? t("useLightMode") : t("useDarkMode")}
            onSelect={onThemeToggle}
          />

          {canInstall ? (
            <button
              className={styles.installItem}
              type="button"
              role="menuitem"
              onClick={async () => {
                close();
                // Still inside the tap, which the browser's prompt requires.
                const prompted = await install();
                if (!prompted) {
                  setIsInstallHelpOpen(true);
                }
              }}
            >
              <span className={styles.installIcon} aria-hidden="true">
                <Download size={18} strokeWidth={2.75} />
              </span>
              <span className={styles.installText}>
                <span className={styles.installLabel}>{tInstall("button")}</span>
                <span className={styles.installHint}>{tInstall("menuHint")}</span>
              </span>
            </button>
          ) : null}
        </div>
      ) : null}

      {isInstallHelpOpen && target ? (
        <InstallHelpDialog
          device={target.device}
          guide={target.guide}
          onClose={() => setIsInstallHelpOpen(false)}
        />
      ) : null}
    </div>
  );
}

function MenuItem({
  icon,
  label,
  badge,
  onSelect,
}: {
  icon: ReactNode;
  label: string;
  badge?: string;
  onSelect: () => void;
}) {
  return (
    <button className={styles.item} type="button" role="menuitem" onClick={onSelect}>
      <span className={styles.itemIcon} aria-hidden="true">
        {icon}
      </span>
      <span className={styles.itemLabel}>{label}</span>
      {badge ? (
        <span className={styles.badge} aria-hidden="true">
          {badge}
        </span>
      ) : null}
    </button>
  );
}
