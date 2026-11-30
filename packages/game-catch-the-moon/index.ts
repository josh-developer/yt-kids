// The default export is the game itself, so the app can lazy-load the whole
// package with `React.lazy(() => import("@repo/game-catch-the-moon"))`.
export { CatchTheMoon as default } from "./ui/catch-the-moon";
export type { CatchTheMoonLabels } from "./labels";
