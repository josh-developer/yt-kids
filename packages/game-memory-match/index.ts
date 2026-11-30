// The default export is the game itself, so the app can lazy-load the whole
// package with `React.lazy(() => import("@repo/game-memory-match"))`.
export { MemoryMatch as default } from "./ui/memory-match";
export type { MemoryMatchLabels } from "./labels";
