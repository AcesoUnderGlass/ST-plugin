import sharp from "sharp";
import { mkdirSync, existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const iconsDir = resolve(__dirname, "icons");
if (!existsSync(iconsDir)) mkdirSync(iconsDir, { recursive: true });

function createSvg(size) {
  const r = size * 0.4;
  const cx = size / 2;
  const cy = size / 2;
  const fontSize = Math.round(size * 0.45);
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="#2196F3"/>
  <text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="${fontSize}" fill="#fff">ST</text>
</svg>`);
}

for (const size of [16, 48, 128]) {
  await sharp(createSvg(size))
    .png()
    .toFile(resolve(iconsDir, `icon-${size}.png`));
  console.log(`Generated icon-${size}.png`);
}

console.log("Done.");
