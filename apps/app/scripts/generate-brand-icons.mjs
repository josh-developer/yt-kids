// Generates every web raster of the logo from its vector source.
// Run with `pnpm --filter app brand-icons`; the PNGs it writes are committed.
// Then run `pnpm --filter app og-image` and `pnpm --filter mobile icons`.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

const PUBLIC = new URL("../public/", import.meta.url).pathname;
const SOURCE = readFileSync(`${PUBLIC}brand-mascot.svg`, "utf8");
const VIEW_BOX = 'viewBox="0 0 512 512"';

// Launchers round their own corners, so `rounded` is only for in-app use. The
// maskable icon zooms out because launchers may crop it to a circle 80% wide;
// the artwork's sky extends past its 512 viewBox to fill the difference.
const targets = [
  { name: "brand-mascot-animation.png", size: 1024, rounded: true },
  { name: "brand-mascot-header.png", size: 256, rounded: true },
  { name: "brand-mascot-source.png", size: 1024 },
  { name: "icon-512.png", size: 512 },
  { name: "icon-192.png", size: 192 },
  { name: "maskable-icon-512.png", size: 512, viewBox: "-94 -84 700 700" },
  { name: "apple-touch-icon.png", size: 180 },
];

for (const { name, size, rounded, viewBox } of targets) {
  const svg = viewBox
    ? SOURCE.replace(VIEW_BOX, `viewBox="${viewBox}"`)
    : SOURCE;
  let image = sharp(Buffer.from(svg), { density: 144 }).resize(size, size);

  if (rounded) {
    const radius = Math.round(size * 0.22);
    const mask = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}"/></svg>`,
    );
    image = image.composite([{ input: mask, blend: "dest-in" }]);
  } else {
    image = image.removeAlpha();
  }

  const buffer = await image
    .png({ compressionLevel: 9, effort: 10, palette: true, quality: 95 })
    .toBuffer();
  writeFileSync(`${PUBLIC}${name}`, buffer);
  console.log(`${name}: ${size}x${size} ${(buffer.length / 1024).toFixed(0)}KB`);
}
