// The default export is the game itself, so the app can lazy-load the whole
// package with `React.lazy(() => import("@repo/game-number-merge"))`.
export { NumberMerge as default } from "./ui/number-merge";
export type { NumberMergeLabels } from "./labels";
