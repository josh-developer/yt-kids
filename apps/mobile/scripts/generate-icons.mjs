// Generates the mobile app's icon assets from the shared mascot source.
// Run with `pnpm --filter mobile icons`; the PNGs it writes are committed.
import { Buffer } from "node:buffer";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

const OUT = new URL("../assets/", import.meta.url).pathname;
const SOURCE = new URL("../../app/public/brand-mascot-source.png", import.meta.url)
  .pathname;
const ROUNDED_SOURCE = new URL(
  "../../app/public/brand-mascot-animation.png",
  import.meta.url,
).pathname;
const VECTOR = readFileSync(
  new URL("../../app/public/brand-mascot.svg", import.meta.url),
  "utf8",
);
// Android crops the foreground to its inner 66 of 108dp, so this one zooms out.
const ADAPTIVE_FOREGROUND = Buffer.from(
  VECTOR.replace('viewBox="0 0 512 512"', 'viewBox="-164 -154 840 840"'),
);
const CANVAS = 1024;

mkdirSync(OUT, { recursive: true });

const targets = [
  { name: "icon.png", source: SOURCE },
  { name: "adaptive-icon.png", source: ADAPTIVE_FOREGROUND },
  { name: "brand-mark.png", source: ROUNDED_SOURCE, size: 256 },
];

for (const target of targets) {
  const buffer = await sharp(target.source)
    .resize(target.size ?? CANVAS, target.size ?? CANVAS, { fit: "cover" })
    .png({ compressionLevel: 9, effort: 10, palette: true, quality: 95 })
    .toBuffer();
  writeFileSync(`${OUT}/${target.name}`, buffer);
  const meta = await sharp(buffer).metadata();
  console.log(
    `${target.name}: ${meta.width}x${meta.height} alpha=${Boolean(meta.hasAlpha)} ${(buffer.length / 1024).toFixed(0)}KB`,
  );
}
