// The default export is the game itself, so the app can lazy-load the whole
// package with `React.lazy(() => import("@repo/game-how-many"))`.
export { HowMany as default } from "./ui/how-many";
export type { HowManyLabels } from "./labels";
