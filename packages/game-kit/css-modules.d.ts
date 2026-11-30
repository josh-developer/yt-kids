// Script file (no imports/exports) on purpose: a wildcard module declaration
// only applies globally from a non-module .d.ts. Every game package pulls this
// in through its tsconfig `include`, the same way the app's `global.d.ts` does.
declare module "*.module.css" {
  const styles: Readonly<Record<string, string>>;
  export default styles;
}
