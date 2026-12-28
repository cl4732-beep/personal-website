# Illustration assets and derivations

The library and typewriter are generated artistic illustrations. Book textures are decorative bindings, not scans of actual editions; tabs and wear do not assert personal annotations. All bibliographic text and reading records come from the catalog.

## December 1, 2026 additions

The approved Living Library reference is the workspace source `exec-aa73eb3a-6793-46a1-875b-c6683fa80bdf.png`. Source PNGs are retained in `/workspace/generated_images/`; optimized production assets are versioned under `public/artwork/`.

| Production asset                                    | Source / derivation                                                                                                                                                                                  |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `covers.webp`, `covers-display.webp`                | `exec-66a1a162-e770-4609-95ae-b74b4e6a93ca.png`; eight blank front-cover materials in one row: navy, sienna, ivory, blue, oxblood, tan, olive, brown. Retained source WebP and 1600px display atlas. |
| `postcard.webp`, `postcard-small.webp`              | Left object from `exec-337cffd2-7488-4113-9c68-0fbcf5e53fea.png`; source crop `(16,183,708,407)`, 360px display.                                                                                     |
| `autumn-leaf.webp`, `autumn-leaf-small.webp`        | Middle object from the same sheet; crop `(768,239,664,322)`, 300px display.                                                                                                                          |
| `mountains.webp`, `mountains-small.webp`            | Right object from that sheet; crop `(1490,245,680,240)`, 320px display.                                                                                                                              |
| `vase-scene-small.webp`                             | Transparent-border trim of the existing vase display image, 372×692. Original full drawing stays unchanged for zoom.                                                                                 |
| `typewriter-body.webp`, `typewriter-body-full.webp` | `exec-bc34d283-a82e-4532-b92a-7e7f94731700.png`; edit of the approved typewriter with the carriage, sheet, keys and spacebar removed for independent animation. 800px display and 1254px full image. |
| `typewriter-full.webp`                              | Full-resolution conversion of the existing `exec-00a639db-331b-4fd1-bb23-1296d9c2ec8d.png`. The SVG clips the original paper, carriage and textured keycaps from this illustration.                  |
| `first-draft.svg`                                   | Exported from the actual server-rendered finished SVG with `scripts/export-typewriter-drawing.mjs`. Source images are embedded once and reused.                                                      |

The original binding atlas, wooden plank, paper card, branch, village and city drawings remain in use. A shared SVG symbol sheet supplies small eye, sun, tower, wolf, bird, arrow, laurel and leaf motifs; titles/authors remain HTML.

`src/components/BookCoverGlyphs.astro` adds original vector ink studies for eight featured titles: a seed/sun for *The Creative Act*, an eye for *Ways of Seeing*, a planetary landscape for *Hyperion*, architecture for *The Fountainhead*, a wolf/forest for *Of Wolves and Men*, a book/laurel for *The Lessons of History*, a schematic path for *Working Backwards*, and blocks for *Buy Then Build*. A botanical study serves other illustrated covers. These are interpretations, not scans or claims about published editions. Material/color variation is deterministic in `src/lib/book-appearance.ts`; this revision adds no raster downloads.

## Regeneration

- `node scripts/optimize-library-artwork.mjs` regenerates binding, cover, wood and card display assets and embedded previews from retained WebP originals.
- After building the Writing page, `node scripts/export-typewriter-drawing.mjs` regenerates the finished standalone typewriter and updates the local build copy.
- Update dimensions in `src/data/artwork.ts` and the vase thumbnail override in `CityDrawing.astro` if a drawing's crop changes. Preserve transparent silhouettes and the visible shelf-contact anchor.
- Exported full drawings load only after expansion; thumbnails and shared material atlases belong to the initial page budget. Do not inline full-size raster drawings into the page HTML.

## December 28, 2026: the room's window

The five places in the window (`public/room/<place>-{sky,far,mid,near}.webp`) are generated paintings, cut into four layers so they can move at different depths. They are artistic views, not photographs. Everything else in the room (furniture, record sleeves, book spines and covers) is drawn in code in `src/room/`; covers are typographic interpretations, not reproductions of published editions.
