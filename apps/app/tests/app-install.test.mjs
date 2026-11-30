import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const UA = {
  iphoneSafari26:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1",
  iphoneSafari18:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  iphoneChrome:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1",
  iphoneChromeOld:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 15_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/112.0.5615.46 Mobile/15E148 Safari/604.1",
  iphoneFirefox:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/133.0 Mobile/15E148 Safari/605.1.15",
  iphoneEdge:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 EdgiOS/131.0.2903.68 Mobile/15E148 Safari/605.1.15",
  iphoneInstagram:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 357.0.0.25.101",
  ipadSafari:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15",
  androidChrome:
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  androidSamsung:
    "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36",
  androidFirefox: "Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0",
  androidEdge:
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 EdgA/131.0.2903.70",
  androidOpera:
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 OPR/86.0.0.0",
  androidYandex:
    "Mozilla/5.0 (Linux; Android 13; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 YaBrowser/24.12.0.0 Mobile Safari/537.36",
  androidTelegram:
    "Mozilla/5.0 (Linux; Android 14; K; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 Telegram-Android/11.5.3",
  macChrome:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  macSafari:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
  windowsEdge:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
  windowsFirefox: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
  windowsOpera:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 OPR/115.0.0.0",
};

const { AppInstallController, detectInstallTarget } = await (async () => {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const server = await createServer({
    root,
    configFile: false,
    logLevel: "error",
    server: { middlewareMode: true },
  });
  try {
    const [controller, guide] = await Promise.all([
      server.ssrLoadModule("/src/features/app-install/model/app-install-controller.ts"),
      server.ssrLoadModule("/src/features/app-install/model/install-guide.ts"),
    ]);
    return { ...controller, ...guide };
  } finally {
    await server.close();
  }
})();

function env(userAgent, { platform = "", maxTouchPoints = 0 } = {}) {
  return { userAgent, platform, maxTouchPoints };
}

test("picks the steps for the exact device and browser", () => {
  const cases = [
    [env(UA.iphoneSafari26, { platform: "iPhone", maxTouchPoints: 5 }), "iphone", "iosSafari"],
    [env(UA.iphoneSafari18, { platform: "iPhone", maxTouchPoints: 5 }), "iphone", "iosSafariLegacy"],
    [env(UA.iphoneChrome, { platform: "iPhone" }), "iphone", "iosChrome"],
    [env(UA.iphoneChromeOld, { platform: "iPhone" }), "iphone", "iosOpenInSafari"],
    [env(UA.iphoneFirefox, { platform: "iPhone" }), "iphone", "iosFirefox"],
    [env(UA.iphoneEdge, { platform: "iPhone" }), "iphone", "iosEdge"],
    [env(UA.iphoneInstagram, { platform: "iPhone" }), "iphone", "inAppIos"],
    // iPadOS claims to be a Mac; the touch screen gives it away.
    [env(UA.ipadSafari, { platform: "MacIntel", maxTouchPoints: 5 }), "ipad", "ipadSafari"],
    [env(UA.androidChrome), "android", "androidChrome"],
    [env(UA.androidSamsung), "android", "androidSamsung"],
    [env(UA.androidFirefox), "android", "androidFirefox"],
    [env(UA.androidEdge), "android", "androidEdge"],
    [env(UA.androidOpera), "android", "androidOpera"],
    [env(UA.androidYandex), "android", "androidOther"],
    [env(UA.androidTelegram), "android", "inAppAndroid"],
    [env(UA.macChrome, { platform: "MacIntel" }), "mac", "desktopChrome"],
    [env(UA.macSafari, { platform: "MacIntel" }), "mac", "macSafari"],
    [env(UA.windowsEdge, { platform: "Win32" }), "computer", "desktopEdge"],
    [env(UA.windowsFirefox, { platform: "Win32" }), "computer", "desktopUnsupported"],
    [env(UA.windowsOpera, { platform: "Win32" }), "computer", "desktopOther"],
  ];

  for (const [environment, device, guide] of cases) {
    assert.deepEqual(detectInstallTarget(environment), { device, guide }, environment.userAgent);
  }
});

test("every guide has steps in every locale, using only icons the dialog draws", () => {
  const guides = readFileSync(
    new URL("../src/features/app-install/model/install-guide.ts", import.meta.url),
    "utf8",
  )
    .match(/export type InstallGuide =([\s\S]*?);/)[1]
    .match(/"([A-Za-z]+)"/g)
    .map((quoted) => quoted.slice(1, -1));
  const dialog = readFileSync(
    new URL("../src/features/app-install/ui/install-help-dialog.tsx", import.meta.url),
    "utf8",
  );
  const iconTags = [...dialog.match(/BUTTON_ICONS[^{]*\{([\s\S]*?)\};/)[1].matchAll(/(\w+):/g)].map(
    (match) => match[1],
  );
  const knownTags = new Set([...iconTags, "b"]);

  for (const locale of ["en", "uz"]) {
    const messages = JSON.parse(
      readFileSync(new URL(`../../../packages/messages/${locale}.json`, import.meta.url), "utf8"),
    ).Install;
    for (const device of ["iphone", "ipad", "android", "mac", "computer"]) {
      assert.ok(messages.title[device], `${locale} title.${device}`);
    }
    for (const store of ["ios", "android", "other"]) {
      assert.ok(messages.storeNote[store], `${locale} storeNote.${store}`);
    }
    assert.deepEqual(Object.keys(messages.steps).sort(), [...guides].sort(), locale);

    for (const guide of guides) {
      const steps = Object.values(messages.steps[guide]);
      assert.ok(steps.length >= 2 && steps.length <= 3, `${locale} ${guide}`);
      for (const step of steps) {
        for (const [, tag] of step.matchAll(/<(\w+)>/g)) {
          assert.ok(knownTags.has(tag), `${locale} ${guide}: <${tag}>`);
        }
      }
    }
  }
});

function fakeHost({ userAgent = UA.macChrome, standalone = false, isIosStandalone = false, earlyPrompt = null } = {}) {
  const listeners = { beforeinstallprompt: new Set(), appinstalled: new Set() };
  return {
    userAgent,
    platform: "MacIntel",
    maxTouchPoints: 0,
    isIosStandalone,
    matchesMedia: (query) => standalone && query.includes("standalone"),
    takeEarlyPrompt: () => earlyPrompt,
    on: (type, listener) => {
      listeners[type].add(listener);
      return () => listeners[type].delete(listener);
    },
    fire: (type, event = new Event(type, { cancelable: true })) => {
      listeners[type].forEach((listener) => listener(event));
      return event;
    },
  };
}

function fakePrompt(outcome) {
  const event = new Event("beforeinstallprompt", { cancelable: true });
  let shown = 0;
  event.prompt = async () => {
    shown += 1;
  };
  event.userChoice = Promise.resolve({ outcome });
  return { event, shownCount: () => shown };
}

test("hides the download button when already running as the installed app", () => {
  assert.equal(new AppInstallController(fakeHost({ standalone: true })).method, "installed");
  assert.equal(
    new AppInstallController(fakeHost({ userAgent: UA.iphoneSafari26, isIosStandalone: true })).method,
    "installed",
  );
});

test("falls back to the guide for this browser when there is no prompt", () => {
  const controller = new AppInstallController(fakeHost({ userAgent: UA.windowsEdge }));
  assert.equal(controller.method, "guide");
  assert.equal(controller.target.guide, "desktopEdge");
});

test("takes over a prompt captured before hydration", async () => {
  const { event, shownCount } = fakePrompt("accepted");
  const controller = new AppInstallController(fakeHost({ earlyPrompt: event }));
  assert.equal(controller.method, "prompt");
  assert.equal(await controller.install(), true);
  assert.equal(shownCount(), 1);
  assert.equal(controller.method, "installed");
});

test("listens for a later prompt, leaves the browser banner alone, and notifies", async () => {
  const host = fakeHost();
  const controller = new AppInstallController(host);
  let notified = 0;
  controller.subscribe(() => {
    notified += 1;
  });

  const { event } = fakePrompt("dismissed");
  host.fire("beforeinstallprompt", event);
  assert.equal(event.defaultPrevented, false);
  assert.equal(controller.method, "prompt");
  assert.equal(notified, 1);

  // Dismissed: the prompt is spent, so fall back to the written steps.
  assert.equal(await controller.install(), true);
  assert.equal(controller.method, "guide");
  assert.equal(await controller.install(), false);
});

test("goes away once the browser reports the app installed", () => {
  const host = fakeHost();
  const controller = new AppInstallController(host);
  host.fire("appinstalled");
  assert.equal(controller.method, "installed");

  controller.dispose();
  host.fire("beforeinstallprompt", fakePrompt("accepted").event);
  assert.equal(controller.method, "installed");
});
