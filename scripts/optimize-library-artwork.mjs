// Keep the original artwork; derive the display sizes and embedded first-paint previews.
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
const materials = [
  {
    name: 'covers',
    display: { width: 1600 },
    quality: 77,
    preview: { width: 400 },
  },
  {
    name: 'bindings',
    display: { height: 600 },
    quality: 78,
    preview: { height: 160 },
  },
  {
    name: 'shelf',
    display: { width: 1400 },
    quality: 76,
    preview: { width: 600 },
  },
  {
    name: 'library-card',
    display: { height: 1400 },
    quality: 78,
    preview: { height: 240 },
  },
];
const previews = {};
for (const { name, display, quality, preview } of materials) {
  const source = `public/artwork/${name}.webp`;
  await sharp(source)
    .resize(display)
    .webp({ quality, effort: 5 })
    .toFile(`public/artwork/${name}-display.webp`);
  const bytes = await sharp(source)
    .resize(preview)
    .webp({ quality: 32, effort: 5 })
    .toBuffer();
  previews[name] = `data:image/webp;base64,${bytes.toString('base64')}`;
}
writeFileSync('src/data/library-previews.json', JSON.stringify(previews));
