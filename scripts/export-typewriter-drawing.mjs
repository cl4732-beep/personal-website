// Export the exact server-rendered finished drawing as a self-contained no-JS image.
// Run after build:strict whenever TypewriterDrawing or its source assets change.
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
const html = readFileSync('.vercel/output/static/writings/index.html', 'utf8');
let svg = html.match(/<svg\b[^>]*data-typewriter[^>]*>[\s\S]*?<\/svg>/)?.[0];
if (!svg)
  throw new Error('Build the Writing page before exporting its drawing.');
const images = {
  '/artwork/typewriter-small.webp': {
    id: 'drawing-machine',
    file: 'typewriter-full.webp',
  },
  '/artwork/typewriter-body.webp': {
    id: 'drawing-body',
    file: 'typewriter-body-full.webp',
  },
};
const defs = Object.values(images)
  .map(
    ({ id, file }) =>
      `<image id="${id}" width="1254" height="1254" href="data:image/webp;base64,${readFileSync('public/artwork/' + file).toString('base64')}"/>`,
  )
  .join('');
svg = svg
  // HTML permits valueless data attributes; standalone SVG is XML.
  .replace(/(\sdata-[\w-]+)(?=[\s>])/g, '$1=""')
  .replace(
    '<svg ',
    '<svg xmlns="http://www.w3.org/2000/svg" width="1254" height="1254" ',
  )
  .replace('<defs>', '<defs>' + defs);
svg = svg.replace(
  /<image\b([^>]*?)href="(\/artwork\/[^" ]+)"([^>]*?)\/?>(?:<\/image>)?/g,
  (_, before, href, after) => {
    if (!images[href]) throw new Error('Unknown drawing image: ' + href);
    return `<use ${before}href="#${images[href].id}"${after.replace(/\/$/, '')}/>`;
  },
);
writeFileSync('public/artwork/first-draft.svg', svg);
copyFileSync(
  'public/artwork/first-draft.svg',
  '.vercel/output/static/artwork/first-draft.svg',
);
console.log(
  `Exported finished typewriter (${Math.round(Buffer.byteLength(svg) / 1024)} KiB); source images embedded once.`,
);
