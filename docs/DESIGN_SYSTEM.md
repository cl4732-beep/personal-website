# The Living Library design system

A personal website that feels like a well-loved book: warm paper, cobalt ink, generous serif headings, and small drawings worth examining. The library should evoke quiet discovery and a room cared for over time.

## Shared identity

- Paper: `#f8e6d3`; raised paper: `#fbf0e2`; quiet tiled grain from `public/textures/paper.svg`.
- Ink: `#183b8b`; darker active ink: `#102b6a`. Use translucent cobalt for hairlines.
- Headings and prose: self-hosted EB Garamond, regular and italic. Centered page titles remain responsive, approximately 52–96px.
- Essay titles: self-hosted Allura and the existing individual muted ink colors. Other interface text stays blue.
- The homepage uses the name once. Inner pages have a small name masthead and large title.
- Keep the approved concise homepage copy, company links, education, and Writing/Books/Email/LinkedIn/Strava/X footer.

## Unique drawings and their viewer

Home owns Rio, São Paulo, Singapore, New York, and Paris. Writing owns the typewriter and notebook; articles use typography without repeated section ornaments. The library owns its branch, hillside village, porcelain vase with flowers, sailboat postcard, autumn leaf, and mountain sketch.

These are generated artistic studies, not photographs or claims about actual possessions. `src/data/artwork.ts` supplies titles, descriptions and dimensions. Images have real links to their full artwork, with optimized display WebPs. The vase has a trimmed display asset so its visible base rests on the plank. Keep decorative wear, ribbons, and tabs distinct from actual reading records; never invent annotations, ratings, dates, or family/publisher details.

The native drawing dialog supports 1×–6× zoom, plus/minus, Fit, wheel, pinch and drag. Keyboard: `+`/`-`, arrows to pan, `0` to fit, Escape to close. Restore focus and the previous scroll lock. Full images load on demand; failures retain a recovery link. The enlarged typewriter reuses the layered SVG and has its own replay, with the underlying animation paused.

## Physical shelf composition

`src/lib/library-scene.ts` generates deterministic visual placements independently of the catalog. Desktop displays hold at most 42 entries, balanced across cases (122 entries become 41/41/40). Each case has three shelves with varied heights, binding thicknesses and lean, plus horizontal stacks. The middle stack has standing volumes on both sides, and its postcard rests against the actual books. Two outward-facing covers provide focal points among denser clusters. Phones use at most 12 entries, tablets at most 18; one set of book elements has precomputed coordinates for all three sizes. Resizing preserves the active book's case. A sparse 25-book prototype was rejected in reference review: preserve the feeling of a collected, well-used library.

The opening display deliberately groups familiar titles from the reference. Every physical volume corresponds to a real catalog entry. New entries receive stable materials and participate in the balanced layout. The source of truth for titles, authors, dates, status, blurbs and Goodreads remains Notion/the saved snapshot.

Bindings, broad cover textures and paper are joined surfaces of one closed volume, with live text and small title/subject motifs. Four treatments—paperback, cloth, leather and jacket—reuse the existing eight-frame texture atlases. Eight featured titles have original SVG cover illustrations, recorded in `BookCoverGlyphs.astro`; these are illustrated interpretations, not reproductions of editions. Front covers use their own atlas instead of stretching a thin spine into a cover. Hover nudges the book forward without turning. Selection travels first, then turns the complete volume toward 60° after 30% of travel; horizontal stacks slide intact. Outward-facing volumes have their own resting angle. The cover never hinges open. `book-pose.ts` shares the projected vertices between server rendering and browser movement, keeps the base supported at the plank's front edge and contains the complete volume within the room. Paper appears on the top as the book tilts. Use projected 2D transforms: some software WebKit renderers expose CSS 3D support but flatten its painting. The projection preserves the intended volume across engines without a GPU or WebGL dependency.

Light comes from the upper left. Book cast shadows use the convex silhouette of the same projected vertices on every frame, with a small contact shadow at the shelf. Flower, plank, postcard, card and leaf shadows fall down and right, with restrained blur and opacity. Keep the flower silhouette inside the shelf room, away from the index. The postcard sits behind a stack; the mountain sketch sits on the wall. Separate shadow layers let books move without flattening their material surfaces. Preserve tight natural spacing and keep every object visibly supported.

The paper detail card stays left of the shelves on desktop, with the compact index to the right. Its fixed, viewport-dependent paper frame does not change with content length. The label, close button and Goodreads link surround one scrollable region containing the full title, author, category, blurb and reading history. Changing books resets this region's scroll; previewing the same book preserves it. Text updates immediately with an interruptible 80ms opacity settle, omitted for reduced motion. Its paperclip, graph backing and edges are illustrated; all details and reading history are live HTML. Selection and shared content connect the three areas; there is no drawn connector.

Center Shelf/List below the filters with 18px Garamond labels, at least 44px targets, a bordered group, pale active fill and blue bottom rule. The mobile Index button has an equivalent target. Reserve a separate feedback row so filtering cannot move the shelves. Use an upright 24px “On these shelves” heading with a blue rule, fixed above the scrolling index.

## Connected interaction

The library has one pinned book and one optional temporary preview. The effective active book drives the physical pose, index highlight and detail card together.

- Pointer movement acknowledges the candidate immediately and starts one 60ms intent timer for that identity. Moving within the same title must not postpone it. Keyboard focus previews immediately; touch selects on tap. Moving toward the card retains the preview. A stationary pointer must not trigger a preview when filtering changes the layout. Leaving the library or pressing Escape restores the pin.
- Click/Enter pins it. Pointer actions do not move focus. Keyboard activation can focus the card heading. Closing details restores the originating control without reopening the card.
- The index lists only books on the current display, in physical order, with approximately 48px rows, 18px titles and smaller authors. Full titles remain available in details and native title hints.
- Clicking a title must not reset the index scroll position. Shelf hover can scroll within the index, never the whole page.
- Search is global. Year and broad subject/detailed topic filters intersect it. Nonmatches stay in place and dim, but cannot be selected. Cases without matches are skipped; empty results offer reset.
- Preserve a still-valid pin; otherwise use the first match on desktop. List view and the no-JavaScript full catalog remain available.
- On phones/tablets, selecting opens the details sheet; the index uses a separate modal. Keep native Escape, focus containment, and focus restoration.

Motion is finite and causal. One exact critically damped spring drives every face, position and shadow, preserving both position and velocity when retargeted. Returning books remain above their neighbors until movement finishes. Only mounted, moving books receive animation writes. Shadow outlines are cached per placement with fixed bounds; resting shadows avoid filtering, while moving/selected shadows keep a fixed soft blur. Keep surface layers ready for the mounted case: dynamically toggling their promotion caused measured rasterization stalls. Off-case volumes remain in inert templates and are mounted/reused on demand; the complete text catalog stays server-rendered. There are no ambient loops or automatic sound. Reduced motion and hidden documents settle immediately, with no CSS micro-transitions on book surfaces; reduced motion also removes the layer-promotion hint.

## Mechanically connected typewriter

`TypewriterDrawing.astro` contains independent paper, carriage, return lever, typebar, keycap and spacebar layers over the illustrated body. `typewriter-timeline.ts` is the single clock: 120ms per character, impact at 35ms, and a 420ms carriage return with paper feed. Glyphs appear at the matching key's impact; spaces depress the spacebar without an ink strike. The sequence lasts 5.8 seconds.

Run once after the art is loaded and visible; replay is explicit. Pause offscreen, while the document is hidden, and while the enlarged drawing is open. Cancel frame work when finished/closed. Reduced motion and no JavaScript show the finished drawing. There is no editor caret or unrelated blinking overlay.

After changing the SVG or its assets, build and run `node scripts/export-typewriter-drawing.mjs`. This exports the same finished scene as the self-contained `first-draft.svg` direct-link fallback, embedding each source image once.

## Loading and quality gates

Render the initial shelf, current-case index, control geometry and populated desktop card in HTML. Never hide them behind JavaScript or an entrance animation. Mobile details remain closed. Embedded binding/cover/wood/card previews provide real materials before downloads; high-resolution material failures leave them intact. Controls enable only after their handlers exist. Reuse image atlases and defer full-resolution drawings until opened.

The current initial library artwork totals 848,944 bytes; keep this under 900KB. Keep library interaction JavaScript under 15KB gzip. `scripts/optimize-library-artwork.mjs` regenerates material display files and previews from the retained originals. `src/data/bindings.json` describes the spine atlas in source coordinates.

Run unit tests, `build:strict`, and browser tests before shipping. `CROSS_BROWSER=1 npm run test:e2e` adds Firefox and WebKit; CI uses all three engines. The real touch-injection test uses Chromium CDP; all engines run mobile layout/dialog tests. Inspect reference comparisons at 1536×1024, plus 320/390px phones and tablet layouts. Test delayed scripts/images, failed textures, global search, rapid previews, selection restoration, keyboard/touch, reduced motion and exact key/ink coordination. Update README and CHANGELOG, then verify the production deployment.

Implementation research: [transform-style and flattening](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/transform-style), [animation performance](https://web.dev/articles/animations-guide), and [reduced interaction motion](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html).
