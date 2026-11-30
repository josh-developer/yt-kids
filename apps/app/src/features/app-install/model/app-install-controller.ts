import {
  detectInstallTarget,
  type BrowserEnvironment,
  type InstallDevice,
  type InstallGuide,
} from "./install-guide";

/**
 * Chromium's install prompt. Not in the DOM lib: only Chromium browsers fire
 * `beforeinstallprompt`, and Safari and Firefox never will.
 */
export interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * How this device can add the app to its home screen:
 * - `installed`: already running as the installed app, so nothing to offer;
 * - `prompt`: the browser handed us its install dialog, one tap installs;
 * - `guide`: no dialog to open, so `target` says which steps to show.
 */
export type InstallMethod = "installed" | "prompt" | "guide";

/** The slice of `window` the controller reads, so it can run without one. */
export interface InstallHost extends BrowserEnvironment {
  /** iOS Safari's own "launched from the home screen" flag. */
  readonly isIosStandalone: boolean;
  matchesMedia: (query: string) => boolean;
  /** A prompt captured before the app hydrated (see the layout's inline script). */
  takeEarlyPrompt: () => InstallPromptEvent | null;
  on: (type: "beforeinstallprompt" | "appinstalled", listener: (event: Event) => void) => () => void;
}

/**
 * Tracks whether the app can still be installed and how. The browser offers
 * its install prompt once per page load and may do so before React mounts,
 * so the controller takes over a prompt the layout stashed early and keeps
 * listening for one after.
 */
export class AppInstallController {
  private prompt: InstallPromptEvent | null = null;
  private installed = false;
  private readonly listeners = new Set<() => void>();
  private readonly detach: Array<() => void> = [];
  /** The device and browser never change under a running page. */
  readonly target: { device: InstallDevice; guide: InstallGuide };

  constructor(private readonly host: InstallHost) {
    this.target = detectInstallTarget(host);
    this.prompt = host.takeEarlyPrompt();
    this.installed = this.isStandalone();

    this.detach.push(
      host.on("beforeinstallprompt", (event) => {
        // Deliberately not preventDefault(): that would hide Chrome's own
        // install banner, which reaches people who never notice our button.
        // The event stays usable for the button either way.
        this.prompt = event as InstallPromptEvent;
        this.emit();
      }),
      host.on("appinstalled", () => {
        this.prompt = null;
        this.installed = true;
        this.emit();
      }),
    );
  }

  get method(): InstallMethod {
    if (this.installed) {
      return "installed";
    }
    return this.prompt ? "prompt" : "guide";
  }

  /**
   * Shows the browser's install dialog. Resolves `true` when there was one to
   * show (whatever the person chose), `false` when the caller has to explain
   * the manual steps instead.
   */
  async install(): Promise<boolean> {
    const prompt = this.prompt;
    if (!prompt) {
      return false;
    }

    // A prompt can only be shown once; the browser fires a fresh event later.
    this.prompt = null;
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === "accepted") {
      this.installed = true;
    }
    this.emit();
    return true;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  dispose() {
    this.detach.forEach((off) => off());
    this.listeners.clear();
  }

  private emit() {
    this.listeners.forEach((listener) => listener());
  }

  private isStandalone() {
    return (
      this.host.isIosStandalone ||
      this.host.matchesMedia("(display-mode: standalone)") ||
      this.host.matchesMedia("(display-mode: window-controls-overlay)") ||
      this.host.matchesMedia("(display-mode: fullscreen)")
    );
  }
}

/**
 * Where the layout's inline script stashes a prompt that arrived before
 * hydration. Spelled out again in `app/[locale]/layout.tsx`, which is a server
 * component and so cannot import this client-side slice.
 */
const EARLY_INSTALL_PROMPT_KEY = "__kidtubeInstallPrompt";

export function browserInstallHost(): InstallHost {
  const stash = window as unknown as Record<string, InstallPromptEvent | undefined>;
  const nav = navigator as Navigator & { standalone?: boolean };

  return {
    userAgent: nav.userAgent,
    platform: nav.platform,
    maxTouchPoints: nav.maxTouchPoints,
    isIosStandalone: nav.standalone === true,
    matchesMedia: (query) => window.matchMedia(query).matches,
    takeEarlyPrompt: () => {
      const early = stash[EARLY_INSTALL_PROMPT_KEY] ?? null;
      delete stash[EARLY_INSTALL_PROMPT_KEY];
      return early;
    },
    on: (type, listener) => {
      window.addEventListener(type, listener);
      return () => window.removeEventListener(type, listener);
    },
  };
}
