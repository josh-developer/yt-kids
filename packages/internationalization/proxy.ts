import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, routing, type AppLocale } from "./routing";

const nextIntl = createMiddleware(routing);

function chosenLocale(request: NextRequest): AppLocale | null {
  const value = request.cookies.get(LOCALE_COOKIE.name)?.value;
  return routing.locales.find((locale) => locale === value) ?? null;
}

function prefixOf(pathname: string): AppLocale | null {
  const [first] = pathname.split("/").filter(Boolean);
  return routing.locales.find((locale) => locale === first) ?? null;
}

/** `/en/watch/x` → `/uz/watch/x`, `/` → `/uz`, `/settings` → `/uz/settings`. */
function pathIn(locale: AppLocale, pathname: string, current: AppLocale | null) {
  const rest = current ? pathname.slice(current.length + 1) : pathname;
  return `/${locale}${rest === "/" ? "" : rest}`;
}

/**
 * The language is the person's choice, or Uzbek. With no choice, next-intl
 * serves whatever the URL names and sends `/` to Uzbek. With one, every page
 * load lands in that language — even a link someone shared in the other one —
 * and the cookie's lifetime starts over, so the choice lasts until they change it.
 *
 * Only page loads are redirected. The client router's background requests
 * (`Sec-Fetch-Dest: empty`) are left alone, so switching languages in-app is
 * never bounced back by a request that raced the new cookie.
 */
export function internationalizationMiddleware(request: NextRequest) {
  const chosen = chosenLocale(request);
  const dest = request.headers.get("sec-fetch-dest");
  const isPageLoad = dest === null || dest === "document";

  if (!chosen || !isPageLoad) {
    return nextIntl(request);
  }

  const { pathname, search } = request.nextUrl;
  const current = prefixOf(pathname);
  const response =
    current === chosen
      ? nextIntl(request)
      : NextResponse.redirect(
          new URL(`${pathIn(chosen, pathname, current)}${search}`, request.url),
        );

  response.cookies.set(LOCALE_COOKIE.name, chosen, {
    path: "/",
    sameSite: "lax",
    maxAge: LOCALE_COOKIE.maxAgeSeconds,
  });
  return response;
}
