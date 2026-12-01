# The Living Library design system

A personal website that feels like a well-loved book: warm paper, cobalt ink, generous serif headings, and small drawings worth looking at closely.

## Shared materials and typography

- Paper: `#f8e6d3`; raised paper: `#fbf0e2`. Use the same quiet, tiled SVG grain across page backgrounds and paper cards.
- Ink: `#183b8b`; active/darker ink: `#102b6a`. Hairline rules use a translucent version of the main ink.
- Headings and prose: self-hosted EB Garamond. Page titles are centered, regular weight, and responsive from 52 to 96 pixels. The home name starts at 48 pixels; long article titles use 42–70 pixels for readable wrapping.
- Essay titles: self-hosted Allura with the existing individual, muted ink colors. Navigation, dates, controls, and prose remain blue.
- The homepage uses its large name once. Inner pages have a small name masthead with two short ink rules, then the large page title.
- Decorative imagery never replaces selectable text or normal links.

## Drawings

The ten standalone illustrations are generated pen-and-ink studies, not photographs or measured architectural surveys. Rio shows Sugarloaf and Guanabara Bay; São Paulo shows MASP on Paulista; Singapore shows Marina Bay; New York shows Central Park from above with surrounding Manhattan buildings; Paris shows the Seine and Eiffel Tower. Writing owns the notebook study and a cobalt typewriter. The cities appear only on Home; individual articles use typography and paper without repeating section artwork. The library has a leafy branch in the upper left, an imagined hilltop village in the upper right, and a blue-and-white vase on its first shelf.

`src/data/artwork.ts` supplies titles, descriptions, and dimensions. `CityDrawing.astro` renders the still illustrations as real links to their full images, with optimized small WebP thumbnails. `WritingIllustration.astro` adds animated type, a moving caret, and small key highlights over the typewriter; its full-image SVG contains the finished page. Transparent image backgrounds let the site's paper show through. The full-resolution image is requested when the visitor opens it. The generated source PNGs remain outside the repository; the web assets are in `public/artwork/`.

Keep drawings small in desktop margins. On narrow screens they flow below the content in an accessible group instead of overlapping the text or disappearing. Each is keyboard reachable, named, and clickable. A light caption appears on hover/focus and stays available on touch screens.

## Drawing viewer

The shared native dialog has a fitted initial view, 1×–6× zoom, plus/minus buttons, Fit drawing, close, and an original-image link. Wheel, double-click, touch pinch, and dragging are supported. Keyboard: `+`/`-` zoom, arrows pan, `0` fits, and Escape closes. Native modal behavior contains focus; closing restores the originating link and the page's previous scroll-lock state. Image failures produce a readable message and an original-image recovery link. Without JavaScript, each drawing link opens the image directly.

## A living library

The shelves sit between a paper detail card on the left and an index on the right. Each display case holds up to 23 books across three shelves: seven upright books and a vase, then two shelves mixing upright volumes with horizontal stacks. The eight-column composition becomes four columns on phones. More books/Previous browses the remaining cases. The complete catalog stays searchable in the index and List view. Search and filters jump to a case with matching books; nonmatches stay in place and dim. Selecting a title in the index opens its case and details. The initial desktop card features The Creative Act without stealing focus.

Eight illustrated binding textures share one optimized WebP atlas, cropped in SVG using `src/data/bindings.json`. Live text and subject-inspired line motifs overlay the worn cloth and leather. Wooden planks and the blank checkout card are separate illustrated materials. There are occasional leaning volumes, ribbons, and paper tabs. These are decorative material treatments; they do not assert that a book has actual personal annotations. No personal notes, ratings, or reading dates are invented.

The detail card uses an illustrated blank cream-paper asset, a paperclip, and graph-paper backing, with live HTML text and reading records overlaid. Do not bake book titles, blurbs, or dates into images. Reading records come from the existing catalog. Explicit `(reread)` entries are grouped with the corresponding title and author surname; distinct volumes and differently titled editions remain separate. Missing dates are labeled as unrecorded.

## Motion, access, and maintenance

Keep motion modest and honor reduced motion. The typewriter runs once for 3.8 seconds when loaded and visible, with an explicit replay button. Do not loop it automatically. Reduced motion and no JavaScript show a finished still. Preserve visible focus, readable contrast, labeled zoom controls, native dialog behavior, and the no-JavaScript catalog. Test phone layouts at 320 and 390 pixels, tablet at 1024, and desktop at 1440. All social links, including X, live in `src/data/site.ts`.

When changing this design, update README and CHANGELOG alongside the implementation and verify the live production page after deployment.

## Sharing image

`node scripts/generate-social-image.mjs` regenerates `public/og-image.png` from the actual fonts, colors, and optimized city illustrations using headless Chromium.

## Library loading

Keep the initial display server-rendered, including the selected book text, index, and the geometry of the filters. Do not hide the shelves behind `.enhanced` or an entrance animation. That class enables behavior only. Buttons are disabled until their handlers are ready. Keep mobile dialogs hidden during initial rendering.

The binding, wood, and card have small embedded previews and preloaded display images. Sharper SVG images start transparent and become opaque on their own successful load event, independent of the external interaction module; a failed download must never cover the preview with a broken-image placeholder. The original material files remain available for regeneration via `scripts/optimize-library-artwork.mjs`. The no-JavaScript full-list fallback remains required.
