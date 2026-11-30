import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import {
  LOCALE_COOKIE,
  routing,
  type AppLocale,
} from "@repo/internationalization/routing";
import { pathForRoute, type AppRoute } from "@/shared/lib/routing/app-routes";

/**
 * Switching language is a real navigation: the server owns the messages and
 * the `<html lang>` attribute. The cookie is written here, before navigating,
 * because this is the only place a person chooses; the proxy then keeps it
 * alive and sends every later visit to this language.
 */
export function useLocaleSwitch(route: AppRoute) {
  const locale = useLocale();
  const router = useRouter();
  const nextLocale: AppLocale =
    routing.locales.find((candidate) => candidate !== locale) ??
    routing.defaultLocale;

  return {
    locale,
    nextLocale,
    switchLocale: () => {
      document.cookie = `${LOCALE_COOKIE.name}=${nextLocale}; path=/; max-age=${LOCALE_COOKIE.maxAgeSeconds}; samesite=lax`;
      router.replace(pathForRoute(route, nextLocale));
    },
  };
}
