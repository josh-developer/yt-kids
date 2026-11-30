import { defineRouting } from "next-intl/routing";
import { DEFAULT_LOCALE, LOCALES } from "@repo/messages";
import "./types";

export const routing = defineRouting({
  // One source of truth, shared with the native app: see `@repo/messages`.
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  // Every URL carries its locale, so a shared link always opens in the
  // language it was shared in. The cookie only decides where `/` lands.
  localePrefix: "always",
  // The device language never decides: see `DEFAULT_LOCALE`. The remembered
  // choice is handled by `./proxy` instead of next-intl's own cookie, which
  // is only written on full page loads and so misses our in-app switch.
  localeDetection: false,
  localeCookie: false,
});

/**
 * The language a person picked in the app. Set by the switch, then refreshed
 * by the proxy on every page load so it never runs out.
 */
export const LOCALE_COOKIE = {
  name: "NEXT_LOCALE",
  // Browsers cap cookie lifetimes at about 400 days; the refresh keeps it rolling.
  maxAgeSeconds: 400 * 24 * 60 * 60,
} as const;

export type AppLocale = (typeof routing.locales)[number];
