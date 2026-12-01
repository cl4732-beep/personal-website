# Clemente Lacerda

A small personal website at **[lacerda.cl](https://lacerda.cl)**: a short introduction, writing, and an interactive bookshelf. Built with Astro 5 and deployed to Vercel from GitHub `main`.

The visual system uses warm textured paper (`#f8e6d3`), cobalt blue (`#183b8b`), and self-hosted EB Garamond. Writing titles use Allura and individual ink colors. The bookshelf adds textured bindings and wooden shelves.

See [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) for the shared visual rules, [CHANGELOG.md](CHANGELOG.md) for the complete redesign record and [book-catalog-research.json](docs/book-catalog-research.json) for bibliography research notes.

## Run locally

Use Node.js 24 and npm. Python 3 is needed only for the browser test server.

```sh
npm ci
npm run dev -- --host 0.0.0.0 --port 4321
```

The site works without external credentials using the checked-in reading snapshot. For live Notion reads, provide these through your secure environment or deployment settings:

| Variable                   | Purpose                                                           |
| -------------------------- | ----------------------------------------------------------------- |
| `NOTION_TOKEN`             | Notion integration token with access to the reading database      |
| `NOTION_BOOKS_DATABASE_ID` | The database ID, or its parent page containing one child database |

The CLI maintenance scripts read process environment variables; they do not automatically load `.env` files. In managed environments using an HTTPS proxy, Node may also require `NODE_USE_ENV_PROXY=1`. Never commit tokens or Notion backups.

## Site structure

| Path                | Content                                                        |
| ------------------- | -------------------------------------------------------------- |
| `/`                 | Introduction, current focus, previous companies and education  |
| `/writings/`        | Published essays grouped by year                               |
| `/writings/<slug>/` | Existing MDX articles and their original URLs                  |
| `/books/`           | Physical bookshelf, searchable index, filters and book details |
| `/rss.xml`          | Writing feed                                                   |

Previous About, Strava dashboard, travel-map, and project URLs permanently redirect home. The footer links directly to the personal Strava profile. Existing serverless APIs and their source remain in the repository for compatibility; they are not part of the redesigned navigation.

## Edit the website

- Homepage copy: `src/pages/index.astro`.
- Companies, contact destinations, and writing ink colors: `src/data/site.ts`.
- Essays: `src/data/writings/*.mdx`; drafts remain excluded.
- Fonts and core styles: `public/fonts/`, `src/styles/global.css`, and `src/styles/typography.css`. Font licenses are included alongside the font files.
- Bookshelf appearance: `src/components/BookSpine.astro`, `BookBinding.astro`, and `src/styles/living-library.css`; shared interaction styles remain in `bookshelf.css`.
- Shelf placement and responsive visual metadata: `src/lib/library-scene.ts`.
- Closed-book geometry and shadows: `src/lib/book-pose.ts`; coordinated movement: `src/scripts/book-motion.ts`.
- Connected book/index/card interaction: `src/scripts/bookshelf.ts`; filtering and reading records: `src/lib/book-model.ts`.
- Mechanical writing illustration: `TypewriterDrawing.astro`, `src/lib/typewriter-timeline.ts`, and `src/scripts/typewriter-player.ts`.

## Maintain the bookshelf

**Notion is the source of truth.** Builds read only books marked `Read` or `Reading`; queued and unpurchased titles are not published. A failed or unavailable Notion connection falls back to `src/data/books/snapshot.json` and displays the saved source date.

The December 1, 2026 snapshot contains **122 entries: 121 read, 1 reading**. Five read entries have no completion date and appear under **Undated**. Original titles, author spellings, audiobook flags, and reading dates are retained, including rereads.

Four additive Notion fields drive the details and filters:

| Property          | Type         | Purpose                                         |
| ----------------- | ------------ | ----------------------------------------------- |
| `Library subject` | Select       | One of the six broad subjects                   |
| `Library topics`  | Multi-select | More specific, searchable topics                |
| `Library blurb`   | Rich text    | Short editorial description                     |
| `Goodreads`       | URL          | Book page or a clearly labeled Goodreads search |

The six subjects are Fiction, Business & investing, Science & technology, History & biography, Life & philosophy, and Creativity & craft. **All subjects** reveals searchable detailed topics. Year, subject/topic, and title/author search combine across the entire catalog.

The library has three densely arranged shelves, with joined cover/spine/page surfaces, horizontal stacks, ribbons, a flower vase and cast shadow, a sailboat postcard, a curled leaf, and a mountain sketch. Desktop cases hold at most 42 books (currently 41/41/40); tablets hold at most 18 and phones at most 12. Shelf/List sits beneath the filters with clear active states and 44px targets. Reserved filter feedback keeps the shelves steady. The upright “On these shelves” heading introduces a compact index in physical order.

Hover/focus coordinates the closed book's pose, index highlight and paper detail card. Click/Enter pins the selection; leaving the library or Escape restores that pin after previewing. A shared geometric model keeps surfaces joined and supported during movement, and derives the cast shadow from the same silhouette. There is no connector line. Filtering dims nonmatches in place, and global search moves to a matching case. At 1100px and below, the index uses a dialog and details use a bottom sheet. List view and the no-JavaScript catalog retain all entries. The sequential refinement and review record is in [docs/LIBRARY_REFINEMENT.md](docs/LIBRARY_REFINEMENT.md).

The handling revision and measured limits are recorded in [docs/LIBRARY_HANDLING.md](docs/LIBRARY_HANDLING.md). Candidate feedback is immediate, with one 60ms hover-intent timer per title. A critically damped spring retains velocity when interrupted; a book travels before it turns. Only mounted, moving books receive animation writes, while other cases remain in inert templates and reuse their nodes when visited. Current-case surface layers remain ready between interactions to avoid rerasterization; resting shadows are simpler than moving shadows. The paper card keeps a fixed frame with full text in one scrollable region. The denser reference composition was restored and approved after reviewing a sparse 25-book prototype.

For a repeatable performance workload, serve the production build locally and run `node scripts/measure-library-performance.mjs http://127.0.0.1:4325/books/`. This runs three warmed hover/selection checks at normal and 4× CPU rates. It is a lab measurement, not a substitute for checking an actual device; retained results include the remaining stressed-run outlier.

`src/data/books/metadata.json` stores the initial descriptions, taxonomy, bibliography references, and Goodreads link types. Descriptions are original editorial summaries, not quotations or personal reviews. 120 identities were matched in Open Library; _Rebeldes Têm Asas_ and _The Compounders_ retain the identities from the reading library. Of the 122 links, 28 use book identifiers found in Open Library and 94 use **Find on Goodreads** searches. Direct Goodreads pages could not be independently inspected during implementation; a search URL is used instead of inventing a book ID.

```sh
# Inspect proposed additive changes; never writes to Notion.
npm run books:sync

# Fill missing editorial fields, retaining all existing values.
# Saves a pre-change backup under ignored .cache/notion-backups/.
npm run books:sync -- --apply

# Refresh the versioned fallback snapshot after editing Notion.
npm run books:refresh
npm run validate:books
```

The initial enrichment was applied to all 122 entries and a subsequent dry run reported zero pending changes. Builds never write to Notion. New published entries appear at the next build; add their editorial fields in Notion to provide a description and subject, then refresh the snapshot when convenient. Unannotated new books remain readable with a description placeholder and Goodreads search link.

## Check changes

```sh
npm test                 # Catalog, layouts, closed-book geometry, and typing tests
npm run build:strict     # Catalog validation, retained location validation, production build
npx playwright install chromium  # Only if a usable system Chromium is unavailable
npm run test:e2e          # Chromium, against the built Vercel static output
npx playwright install --with-deps firefox webkit  # Optional local cross-browser setup
CROSS_BROWSER=1 npm run test:e2e   # Chromium + Firefox + WebKit
```

Browser coverage includes the homepage links, all ten published article routes, combined filters, search/reset, topic selection, book details, mobile dialogs and focus restoration, list view, reduced motion, small-screen overflow, and the no-JavaScript catalog. It also measures actual book-surface joins and bounds during preview and selection, including reduced motion. CI runs these checks in Chromium, Firefox and WebKit on pushes and pull requests. The pinch-injection check uses Chromium CDP; all three engines test mobile layouts and dialogs. Playwright uses `/usr/bin/chromium` when present and its downloaded Chromium otherwise.

## Deploy and refresh

Push to GitHub `main` to trigger the existing Vercel production integration for `lacerda.cl`. The Vercel project must have the two Notion variables configured for live refresh; cloud development environment variables are separate from Vercel's settings. Without them the deployment still serves the saved catalog.

`.github/workflows/scheduled-rebuild.yml` requests a daily Vercel rebuild at 08:00 UTC through the existing `VERCEL_DEPLOY_HOOK` GitHub Actions secret. GitHub can disable scheduled workflows after repository inactivity. The workflow now fails clearly if the secret is missing or the hook returns an error. A manual run is available from GitHub Actions.

After deployment, verify the custom domain, `/books/`, `/writings/`, article URLs, RSS, and the retired-route redirects. To roll back the redesign, revert its commit on `main` and let Vercel redeploy; the additive Notion fields can remain without affecting the old reader.

## Drawings and the Living Library

The homepage includes Rio, São Paulo, Singapore, New York, and Paris as small ink drawings. Writing and Books carry the same paper and large centered heading style, with illustrations unique to each section. City drawings belong only to Home. Writing has its own typewriter and notebook; article pages keep the shared typography and paper without repeating these drawings. Every drawing opens a full-resolution viewer with button/keyboard zoom, wheel zoom, touch pinch, drag-to-pan, Fit drawing, and Escape/close with focus restoration. Without JavaScript its link opens the image directly. Full drawing images load only when opened; optimized thumbnails keep the page lighter. Shared shelf materials use a single binding atlas, a wood plank, and a blank paper-card asset.

Artwork metadata is in `src/data/artwork.ts`; drawing links, page ornaments, and the viewer are shared components. WebP assets are in `public/artwork/`; paper grain is in `public/textures/paper.svg`. The illustrations are generated artistic studies. The viewer and responsive behavior are covered by browser tests.

The Living Library follows the approved reference with tightly arranged volumes and tactile details. Books use illustrated spine and cover atlases plus projected surface transforms, preserving depth even in software browser renderers. Its card includes catalog-backed reading records. Book wear, tabs and ribbons are visual details, not fabricated notes or ratings. The footer includes [X](https://x.com/cnmlml). The current library art budget is **848,944 bytes** for the display materials and scene illustrations.

Regenerate the sharing image with `node scripts/generate-social-image.mjs` after changing the main visual identity. Browser tests also cover paging across shelf cases and drawing zoom/pan, touch pinch, failed image loading, and focus restoration.

### Writing animation

The typewriter uses independent illustrated body, paper, carriage, keycap and typebar layers. One character timeline coordinates the matching key, ink strike, carriage step, spacebar and paper feed. It runs once for 5.8 seconds when loaded and visible, with explicit replay in both the page and zoomed viewer. It pauses offscreen/hidden and while the enlarged drawing is open. Reduced motion and no JavaScript retain a finished still.

After changing the typewriter, run `npm run build:strict` followed by `node scripts/export-typewriter-drawing.mjs`. The latter exports the actual finished SVG to `public/artwork/first-draft.svg`, embedding each source image once for the direct-link/no-JavaScript fallback. Full-resolution machine images load only in the drawing viewer; failed upgrades retain the display art.

### Books at first paint

Initial books (41 desktop, 18 tablet, 12 phone), the compact desktop index, populated card and reserved controls are rendered in HTML. They do not wait for JavaScript. Tiny embedded previews cover bindings, front covers, wood and paper; successful display downloads sharpen them. Failed downloads preserve the previews. Controls enable when handlers are ready, and mobile dialogs remain closed until selected. The no-JavaScript fallback exposes the full catalog.

Run `node scripts/optimize-library-artwork.mjs` to regenerate display materials and preview data from retained originals. Atlas coordinates remain independent of scaled file resolution. Bibliography source URLs and Notion IDs stay out of the client filter payload. Regression tests hold JavaScript and textures, assert visible books and unchanged geometry, then verify interactions after release.

Asset provenance and derivations are recorded in [docs/illustration-assets.md](docs/illustration-assets.md). Update [CHANGELOG.md](CHANGELOG.md) for each release and verify the custom domain after deployment.
