// Module file (the import matters): `declare module "react"` only augments —
// rather than shadows — react's types when this file is itself a module.
import "react";

declare module "react" {
  interface CSSProperties {
    // Games position pieces through custom properties set inline.
    [key: `--${string}`]: string | number | undefined;
  }
}
