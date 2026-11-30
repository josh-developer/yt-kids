import { useCallback, useEffect, useState } from "react";
import {
  AppInstallController,
  browserInstallHost,
  type InstallMethod,
} from "./app-install-controller";

/**
 * Installed until proven otherwise: the server cannot know, and rendering the
 * button only after mount keeps it from flashing for people who already have
 * the app.
 */
export function useAppInstall() {
  const [controller, setController] = useState<AppInstallController | null>(null);
  const [method, setMethod] = useState<InstallMethod>("installed");
  const [target, setTarget] = useState<AppInstallController["target"] | null>(null);

  useEffect(() => {
    const next = new AppInstallController(browserInstallHost());
    const sync = () => setMethod(next.method);
    const unsubscribe = next.subscribe(sync);
    const frame = window.requestAnimationFrame(() => {
      setController(next);
      setTarget(next.target);
      sync();
    });

    return () => {
      window.cancelAnimationFrame(frame);
      unsubscribe();
      next.dispose();
    };
  }, []);

  const install = useCallback(
    async () => (controller ? controller.install() : false),
    [controller],
  );

  return { method, target, install };
}
