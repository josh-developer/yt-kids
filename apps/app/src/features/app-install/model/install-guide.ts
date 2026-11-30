/**
 * Which hand-written steps fit this browser, for when it gives us no install
 * dialog to open. Each guide names the exact buttons that browser shows, so
 * the dialog never has to say "or" or "if you don't see it".
 */
export type InstallGuide =
  // iPhone / iPad
  | "ipadSafari"
  | "iosSafari"
  | "iosSafariLegacy"
  | "iosChrome"
  | "iosFirefox"
  | "iosEdge"
  | "iosOther"
  /** Before iOS 16.4 only Safari could add to the home screen. */
  | "iosOpenInSafari"
  // Android
  | "androidChrome"
  | "androidSamsung"
  | "androidFirefox"
  | "androidEdge"
  | "androidOpera"
  | "androidOther"
  // Computers
  | "desktopChrome"
  | "desktopEdge"
  | "macSafari"
  /** Desktop Firefox cannot install web apps at all. */
  | "desktopUnsupported"
  | "desktopOther"
  /** Telegram, Instagram, Facebook... their built-in browsers cannot install. */
  | "inAppIos"
  | "inAppAndroid";

export type InstallDevice = "iphone" | "ipad" | "android" | "mac" | "computer";

export interface BrowserEnvironment {
  readonly userAgent: string;
  readonly platform: string;
  readonly maxTouchPoints: number;
}

const IN_APP = /Telegram|Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly|Snapchat|Twitter|; wv\)/i;

export function detectInstallTarget(env: BrowserEnvironment): {
  device: InstallDevice;
  guide: InstallGuide;
} {
  const ua = env.userAgent;
  // iPadOS reports itself as a Mac; the touch screen gives it away.
  const isIpad = /iPad/.test(ua) || (env.platform === "MacIntel" && env.maxTouchPoints > 1);
  const isIos = isIpad || /iPhone|iPod/.test(ua);

  if (isIos) {
    const guide = iosGuide(ua);
    // iPad Safari keeps Share in its top toolbar in every version.
    const isSafari = guide === "iosSafari" || guide === "iosSafariLegacy";
    return {
      device: isIpad ? "ipad" : "iphone",
      guide: isIpad && isSafari ? "ipadSafari" : guide,
    };
  }

  if (/Android/.test(ua)) {
    return { device: "android", guide: androidGuide(ua) };
  }

  const device: InstallDevice = /Macintosh/.test(ua) ? "mac" : "computer";
  return { device, guide: desktopGuide(ua) };
}

function iosGuide(ua: string): InstallGuide {
  if (IN_APP.test(ua)) {
    return "inAppIos";
  }

  const isOtherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|YaBrowser|DuckDuckGo|GSA\//.test(ua);
  if (!isOtherBrowser) {
    // Safari 26 tucked Share behind the "⋯" button. Its UA keeps reporting an
    // older iOS, so read Safari's own version, not the OS one.
    const safari = Number(/Version\/(\d+)/.exec(ua)?.[1] ?? 0);
    return safari >= 26 ? "iosSafari" : "iosSafariLegacy";
  }

  const [, major = "0", minor = "0"] = /OS (\d+)_(\d+)/.exec(ua) ?? [];
  if (Number(major) < 16 || (Number(major) === 16 && Number(minor) < 4)) {
    return "iosOpenInSafari";
  }
  if (/CriOS/.test(ua)) return "iosChrome";
  if (/FxiOS/.test(ua)) return "iosFirefox";
  if (/EdgiOS/.test(ua)) return "iosEdge";
  return "iosOther";
}

function androidGuide(ua: string): InstallGuide {
  if (IN_APP.test(ua)) return "inAppAndroid";
  if (/SamsungBrowser/.test(ua)) return "androidSamsung";
  if (/Firefox\//.test(ua)) return "androidFirefox";
  if (/EdgA\//.test(ua)) return "androidEdge";
  if (/OPR\/|Opera/.test(ua)) return "androidOpera";
  if (/YaBrowser|UCBrowser|MiuiBrowser|HuaweiBrowser/.test(ua)) return "androidOther";
  if (/Chrome\//.test(ua)) return "androidChrome";
  return "androidOther";
}

function desktopGuide(ua: string): InstallGuide {
  if (/Edg\//.test(ua)) return "desktopEdge";
  if (/Firefox\//.test(ua)) return "desktopUnsupported";
  if (/OPR\/|YaBrowser/.test(ua)) return "desktopOther";
  if (/Chrome\//.test(ua)) return "desktopChrome";
  if (/Macintosh/.test(ua) && /Safari\//.test(ua)) return "macSafari";
  return "desktopOther";
}
