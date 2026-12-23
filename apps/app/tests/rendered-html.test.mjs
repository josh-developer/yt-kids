import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render(path = "/", headers = {}) {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${path}`, {
      headers: { accept: "text/html", ...headers },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the Mitti Play app shell in English", async () => {
  const response = await render("/en");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html lang="en"/);
  assert.match(html, /<title>Mitti Play<\/title>/i);
  assert.match(html, /Switch language/);
  assert.match(html, /Search videos and games/);
  assert.match(html, /\/_thumb\/[A-Za-z0-9_-]{11}\/card/);
  assert.match(html, /(?:views|Playlist|YouTube)/);
  assert.doesNotMatch(html, /Baby Shark Dance/);
  assert.match(html, /Parent/);
  assert.doesNotMatch(html, /Codex/);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton/);
});

test("server-renders Uzbek copy without a client-side language flip", async () => {
  const response = await render("/uz");
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(html, /<html lang="uz"/);
  assert.match(html, /Tilni almashtirish/);
  assert.match(html, /Video va o&#x27;yinlarni qidirish|Video va o'yinlarni qidirish/);
  assert.match(html, /marta ko&#x27;rilgan|marta ko'rilgan/);
  assert.doesNotMatch(html, /Search videos and games/);
});

test("localizes page metadata per locale", async () => {
  const [english, uzbek] = await Promise.all([
    render("/en/settings"),
    render("/uz/settings"),
  ]);

  assert.match(await english.text(), /<title>Video settings \| Mitti Play<\/title>/i);
  assert.match(
    await uzbek.text(),
    /<title>Video sozlamalari \| Mitti Play<\/title>/i,
  );
});

test("publishes SEO signals per locale", async () => {
  const html = await (await render("/en")).text();

  // Canonical + hreflang: /en and /uz are one page in two languages.
  assert.match(
    html,
    /<link rel="canonical" href="https:\/\/kidtube\.uz\/en"\/?>/,
  );
  assert.match(
    html,
    /<link rel="alternate" hrefLang="uz" href="https:\/\/kidtube\.uz\/uz"\/?>/,
  );
  assert.match(
    html,
    /<link rel="alternate" hrefLang="x-default" href="https:\/\/kidtube\.uz\/uz"\/?>/,
  );

  // The share card and its locale.
  assert.match(html, /property="og:image"[^>]*og-image\.png/);
  assert.match(html, /property="og:locale" content="en_US"/);

  // Structured data: the home page states the one WebApplication entity.
  assert.match(html, /application\/ld\+json/);
  assert.match(html, /"@type":"WebApplication"/);

  const uzbek = await (await render("/uz/privacy")).text();
  assert.match(
    uzbek,
    /<link rel="canonical" href="https:\/\/kidtube\.uz\/uz\/privacy"\/?>/,
  );
  assert.match(uzbek, /property="og:locale" content="uz_UZ"/);
});

test("titles watch pages from the shipped catalog", async () => {
  // The first catalog entry, read from the data file itself so the test
  // follows the catalog instead of pinning a copy of it.
  const catalog = await readFile(
    new URL("../../../packages/catalog/curated-videos.ts", import.meta.url),
    "utf8",
  );
  const id = catalog.match(/id: "([^"]+)"/)?.[1];
  const youtubeId = catalog.match(/videoId: "([^"]+)"/)?.[1];
  const title = catalog.match(/title: "([^"]+)"/)?.[1];
  assert.ok(id && youtubeId && title, "catalog data file yields a first entry");

  const html = await (await render(`/en/watch/${id}`)).text();
  const escapedTitle = title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // A catalog video's page carries its real title and its own thumbnail.
  assert.match(html, new RegExp(`<title>${escapedTitle} \\| Mitti Play</title>`));
  assert.match(
    html,
    new RegExp(`property="og:image"[^>]*/_thumb/${youtubeId}/poster`),
  );

  // A parent-added id still gets a thumbnail; the title stays generic.
  const custom = await (await render(`/en/watch/custom-${youtubeId}`)).text();
  assert.match(custom, /<title>Watch \| Mitti Play<\/title>/);
  assert.match(
    custom,
    new RegExp(`property="og:image"[^>]*/_thumb/${youtubeId}/poster`),
  );
});

test("opens in Uzbek whatever the device language", async () => {
  const fallback = await render("/");
  assert.equal(fallback.status, 307);
  assert.match(fallback.headers.get("location") ?? "", /\/uz$/);

  const englishDevice = await render("/", { "accept-language": "en-US,en;q=0.9" });
  assert.equal(englishDevice.status, 307);
  assert.match(englishDevice.headers.get("location") ?? "", /\/uz$/);

  // Without a choice made, a link opens in the language it names.
  const sharedLink = await render("/en", { "accept-language": "uz-UZ,uz;q=0.9" });
  assert.equal(sharedLink.status, 200);
});

test("keeps a language chosen in the app until it is changed", async () => {
  const remembered = await render("/", { cookie: "NEXT_LOCALE=en" });
  assert.equal(remembered.status, 307);
  assert.match(remembered.headers.get("location") ?? "", /\/en$/);
  // Each visit restarts the cookie's lifetime, so the choice never expires.
  assert.match(remembered.headers.get("set-cookie") ?? "", /NEXT_LOCALE=en;.*Max-Age=34560000/i);

  // Even a link shared in the other language opens in the chosen one.
  const sharedLink = await render("/uz/games?x=1", {
    cookie: "NEXT_LOCALE=en",
    "sec-fetch-dest": "document",
  });
  assert.equal(sharedLink.status, 307);
  assert.match(sharedLink.headers.get("location") ?? "", /\/en\/games\?x=1$/);

  const chosenPage = await render("/en", { cookie: "NEXT_LOCALE=en" });
  assert.equal(chosenPage.status, 200);

  // The client router's background fetches are never bounced, so an in-app
  // switch cannot be undone by a request that raced the new cookie.
  const background = await render("/uz", {
    cookie: "NEXT_LOCALE=en",
    "sec-fetch-dest": "empty",
  });
  assert.equal(background.status, 200);
});

test("keeps the feature-sliced layout intact", async () => {
  const [shell, layout, page, watchPage, player, urls, css, packageJson] =
    await Promise.all([
      readFile(new URL("../app/_shell/kids-tube-app.tsx", import.meta.url), "utf8"),
      readFile(new URL("../app/[locale]/layout.tsx", import.meta.url), "utf8"),
      readFile(new URL("../app/[locale]/page.tsx", import.meta.url), "utf8"),
      readFile(new URL("../src/pages/watch/ui/watch-page.tsx", import.meta.url), "utf8"),
      readFile(
        new URL(
          "../src/widgets/player/ui/safe-youtube-player.tsx",
          import.meta.url,
        ),
        "utf8",
      ),
      readFile(
        new URL("../src/shared/api/youtube/youtube-urls.ts", import.meta.url),
        "utf8",
      ),
      readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
      readFile(new URL("../package.json", import.meta.url), "utf8"),
    ]);

  const playerCss = await readFile(
    new URL("../src/widgets/player/ui/player.module.css", import.meta.url),
    "utf8",
  );

  // The app layer only routes and composes; logic lives in the layers below.
  assert.match(page, /export async function generateMetadata/);
  assert.match(page, /<KidsTubeApp \/>/);
  assert.match(layout, /<html lang=\{locale\}>/);
  assert.match(layout, /NextIntlClientProvider/);
  assert.match(shell, /@\/pages\/home/);
  assert.match(shell, /@\/entities\/library/);
  assert.match(shell, /function goHome\(\)[\s\S]*setHomeQuery\(""\)/);
  assert.match(shell, /function openPreviousVideo\(\)[\s\S]*refreshRecommendations\(\)/);
  assert.match(watchPage, /<Recommendations[\s\S]*key=\{recommendationKey\}/);
  assert.doesNotMatch(shell, /localStorage/);

  // Player hardening must survive the split into hooks and sub-components.
  assert.match(urls, /youtube-nocookie\.com/);
  assert.match(urls, /controls:\s*"0"/);
  assert.match(
    player,
    /sandbox="allow-scripts allow-same-origin allow-presentation"/,
  );
  // The embed stays untouchable, wherever its stylesheet lives.
  assert.match(playerCss, /\.youtubeMount[\s\S]*?pointer-events:\s*none/);

  // globals.css is tokens, element defaults and the tooltip — nothing else.
  // Component rules belong to a `*.module.css` beside the component.
  assert.match(css, /--brand-red/);
  assert.match(css, /\[data-tooltip\]/);
  assert.doesNotMatch(css, /\.(player|video|topbar|settings|recommendation)/);

  assert.match(packageJson, /"name": "app"/);
  assert.match(packageJson, /"lucide-react":/);
  assert.match(packageJson, /"next-intl":/);
  assert.doesNotMatch(layout, /codex-preview|_sites-preview|themeColor/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
});

test("keeps every message key in sync across locales", async () => {
  const [en, uz] = await Promise.all([
    readFile(new URL("../../../packages/messages/en.json", import.meta.url), "utf8"),
    readFile(new URL("../../../packages/messages/uz.json", import.meta.url), "utf8"),
  ]);

  function flatten(value, prefix = "") {
    return Object.entries(value).flatMap(([key, entry]) =>
      typeof entry === "object" && entry !== null
        ? flatten(entry, `${prefix}${key}.`)
        : [`${prefix}${key}`],
    );
  }

  assert.deepEqual(
    flatten(JSON.parse(en)).sort(),
    flatten(JSON.parse(uz)).sort(),
  );
});

test("server-renders the games list and a game's stage per locale", async () => {
  const [list, game, uzGame, unknown] = await Promise.all([
    render("/en/games"),
    render("/en/games/number-merge"),
    render("/uz/games/number-merge"),
    render("/en/games/no-such-game"),
  ]);

  const listHtml = await list.text();
  assert.equal(list.status, 200);
  assert.match(listHtml, /<title>Games \| Mitti Play<\/title>/);
  assert.match(listHtml, /Number Merge/);

  const gameHtml = await game.text();
  assert.match(gameHtml, /<title>Number Merge \| Mitti Play<\/title>/);
  assert.match(gameHtml, /Back to games/);

  assert.match(await uzGame.text(), /<title>Raqamlar birlashuvi \| Mitti Play<\/title>/);

  const moon = await (await render("/uz/games/catch-the-moon")).text();
  assert.match(moon, /<title>Oyni tuting \| Mitti Play<\/title>/);
  assert.match(listHtml, /Catch the Moon/);
  assert.match(listHtml, /Memory Match/);
  // Each card states the youngest age it suits.
  assert.match(listHtml, /aria-label="For ages 1 and up"/);
  assert.match(
    await (await render("/uz/games/memory-match")).text(),
    /<title>Juftini toping \| Mitti Play<\/title>/,
  );
  assert.match(listHtml, /Balloon Pop/);
  assert.match(
    await (await render("/uz/games/balloon-pop")).text(),
    /<title>Sharlarni yoring \| Mitti Play<\/title>/,
  );
  assert.match(listHtml, /How Many\?/);
  assert.match(
    await (await render("/uz/games/how-many")).text(),
    /<title>Nechta\? \| Mitti Play<\/title>/,
  );
  assert.match(listHtml, /Pop the Number/);
  assert.match(
    await (await render("/uz/games/pop-number")).text(),
    /<title>Raqamli sharlar \| Mitti Play<\/title>/,
  );
  assert.equal(unknown.status, 404);
});
