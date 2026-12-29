# Change log

## December 29, 2026: A smoother opening

- The opening is one continuous movement. The painting on the page already draws back while the room loads, and the camera takes over at the same size and speed.
- Every shader is built and every texture is on the graphics card before the camera moves. The room also picks a sharpness the device can hold at full speed first.
- About: clicking anywhere on a city's row changes the view in the window. The Paris essay link still opens the essay.
- Company descriptions fit on one line.
- Books without a description no longer show filler text.

## December 28, 2026: One room

- The site is one 3D room. Labels in the room lead to Writing, Books and About me; one button at the top left leads back. Every page keeps its own address.
- Essays are records: choosing one takes it off the wall, puts it on, and slides the essay out beside the turntable.
- Books come off the shelf into focus one at a time, with a timeline by year and a searchable list that jumps to any of them.
- About is back at `/about/`: a train ride past five painted places, with work and contact links.
- One slider takes the room from golden hour to lamplight, and then to vinyl crackle. The choice is remembered.
- Without 3D or JavaScript, the same pages are plain documents. Reduced motion replaces camera moves with cuts.
- New sharing images are photographs of the real pages (`npm run images:share`).
- Browser tests were rewritten. Earlier components and artwork stay in the repository, unused.

## December 26, 2026: Rio, the paper and the time machine

- Every page has a short menu: Writing, Books, Contact. The footer keeps the outside links and adds RSS.
- Home opens on a Rio you can move through. Each city says what happened there, and the latest essays and current book are on the page.
- Writing is a typewriter whose sheet becomes the essay. Essays now have one of three themes, with one colour each.
- Essays have a 45 to 75 character line, 17 px tables, the description under the title, and a next essay on the same theme.
- Books is seven painted stories to travel through, then all books by year with search. It replaces the shelf, whose code is kept but unused.
- Added a 404 page, sitemap, robots.txt and a sharing card for each essay.
- Browser tests were rewritten for the new pages; unit tests cover book titles, grouping and story files.

## December 1, 2026 — Living Library handling and approved reference composition

- Added immediate pointer feedback and identity-based hover intent, without restarting the timer as the pointer moves within a title. Kept preview/pin/card/index state connected.
- Made off-case physical books inert and mounted/reused cases on demand; selection changes update affected identities, and animation paints only moving, mounted volumes.
- Replaced restarting easing with a critically damped spring preserving velocity. Books travel before turning; closed faces share one projection and cached shadow silhouettes. Ribbons and tabs belong to the spine surface.
- Added four binding treatments and eight original cover illustrations. After preview feedback that 25 books felt empty, restored 41/41/40 desktop cases with two outward-facing covers, tightly grouped spines, varied heights/thicknesses, a middle stack surrounded by standing volumes, closer planks and richer visible wear. Kept the leaf, postcard, vase and sketches physically placed.
- Fixed the paper-card frame and anchored its controls around a single scrollable text/reading-history region. Full text updates immediately with a brief, interruptible ink transition; preserve same-book scroll and reset it on a changed selection.
- Used browser traces to identify texture rerasterization from layer churn. Retained surface layers only for the mounted case and simplified resting/contact shadows while preserving detailed moving shadows. The warmed normal-speed runs now have 16.7–16.8ms p95 frame intervals and no tasks over 50ms. Throttled p95 stays at 33.3–33.4ms, with one documented stressed selection outlier; see the handling record and retained raw measurements.
- Corrected mobile first-paint card visibility introduced by the new flex frame. Preserved server-rendered shelves, embedded material previews, all 122 entries, filtering, keyboard/touch behavior and reduced motion.
- Added a repeatable performance script, card stability/scroll/focus coverage and the handling review record. Updated README, the design system and illustration provenance. The user approved the denser visual revision. No Notion/catalog changes or new raster downloads.
- Validation: strict production build, 13 unit tests and 73 browser checks passed across Chromium, Firefox and WebKit; two expected skips cover Chromium-specific CDP touch injection. Interaction JavaScript is 6,517 bytes gzip; library display artwork remains 848,944 bytes.

## December 1, 2026 — Sequential Living Library refinement

Implemented and visually reviewed five checkpoints in order; the detailed record is in [docs/LIBRARY_REFINEMENT.md](docs/LIBRARY_REFINEMENT.md).

- Moved Shelf/List below the filters, enlarged their labels and targets, and added clear active styling. Gave mobile Index the same prominence. Reserved space for filter feedback to prevent shelf movement and unintended previews under a stationary pointer.
- Made “On these shelves” an upright 24px heading with a blue rule, retaining compact rows and independent index scrolling.
- Removed the connector line, its frame loop and its dedicated observers while preserving coordinated book, card and index selection.
- Replaced independently transformed book faces with a shared closed-volume model. Covers remain attached during preview, selection and interrupted movement; complete volumes stay within the room and on their shelves. Kept horizontal stacks intact and made reduced-motion states immediate in all browser engines.
- Derived moving cast shadows from the book silhouettes, added restrained contact shadows, and unified the upper-left light source across the vase, planks, postcard, leaf and card. Moved the vase inward to keep its shadow clear of the index.
- Preserved server-rendered first paint, embedded material previews, all 122 catalog entries, existing filters, dialogs and keyboard behavior. The display-art budget remains 848,944 bytes.
- Added geometry unit and browser checks; updated README and the canonical design system. Reviewed desktop, tablet, phone, intermediate book poses and the vase at close range.
- Verification: strict build, ten unit tests and 64 browser checks passed across Chromium, Firefox and WebKit; two expected skips cover the Chromium-only CDP pinch test.
- Verified the deployed desktop/phone library on the custom domain. After inspecting a CI WebKit trace showing a successful vase opening after slow stability frames, adjusted the gallery test's bounded timeout without bypassing clickability or viewer assertions.

## December 1, 2026 — Connected Living Library and mechanical typewriter

### Library composition and illustration

- Replaced the equal-width shelf grid with deterministic, balanced scenes: up to 42 books on desktop, 18 on tablets, and 12 on phones. The 122-entry desktop collection now occupies three cases (41/41/40), with one DOM representation per entry.
- Added independent spine, broad cover and page-edge surfaces; stronger cover-revealing selection, lighter temporary previews, and sliding horizontal stacks. Used projected transforms after visual testing exposed flattened CSS 3D painting in a software WebKit renderer.
- Added a dedicated eight-material cover atlas, embedded cover previews, title/subject-specific ink motifs, varied widths/heights/lean, ribbons, and paper tabs. All lettering remains live text.
- Added the illustrated sailboat postcard, curled autumn leaf and mountain sketch. Kept the branch and hillside village. Added consistent upper-left lighting, book/shelf contact shadows, and a distinct flower/vase cast shadow.
- Trimmed the vase's display padding and anchored its visible base to the shelf. Kept the postcard behind the horizontal stack while preserving clickable exposed artwork.
- Preserved the paperclip/graph-paper detail card and actual catalog reading records. Added a thin dynamic connector between the active book and card, including explicit SVG dimensions for WebKit.

### Connected behavior and responsive access

- Added separate pinned and temporary-preview state driving the book, card, index and connector together. Index hover/focus now pulls out the corresponding book; shelf hover highlights and reveals its index row.
- Clicking or Enter pins a book; leaving the library or Escape restores the pin after previewing. Pointer selections retain focus, keyboard selections can focus the card heading, and closing restores the trigger without reopening details.
- Made the index compact and limited to the current display, in physical order. Kept global title/author search, broad subjects, detailed topics, years, list view and the full no-JavaScript catalog.
- Preserved positions while filtering, disabled dimmed nonmatches, skipped cases without matches, and retained valid selections where possible. Empty results provide reset.
- Fixed index scroll resets that could trigger another preview under the pointer after a click. Kept index scrolling contained, added rapid-preview cancellation, and prevented projected artwork from intercepting filters or creating horizontal page scrolling.
- Re-composed smaller shelves for phones/tablets; preserved native index dialogs, bottom detail sheets, focus restoration and reduced-motion behavior. No public family or publisher text was added.

### Writing and drawing viewer

- Replaced unrelated text reveals/blinking overlays with a character-driven mechanical timeline: matching key depression, typebar impact, glyph appearance, key release, carriage movement, spacebar and paper feed.
- Created an illustrated body without baked-in keys, layered original textured keycaps and separate moving parts, and removed the editor caret.
- Retained finite once-per-view playback and explicit replay; added replay to the expanded/zoomable illustration using the same SVG. Pause the underlying animation while its enlarged drawing is open; retain completed art for reduced motion/no JavaScript.
- Added gradual full-resolution upgrades in the viewer, preserving display images when upgrades fail. Made viewer cleanup idempotent.
- Added an exporter for the exact finished no-JavaScript SVG, with each source image embedded once.
- Separated the blank paper crop from the roller hardware, kept every typed line visible, and normalized HTML data attributes to valid standalone SVG/XML. Added a browser decode check for the direct drawing link.

### Loading, quality and maintenance

- Preserved server-rendered books/card/index, disabled-until-ready controls, embedded material previews, failed-texture fallbacks, and stable first-paint geometry. No WebGL or new runtime framework was added.
- Initial library display artwork totals 848,944 bytes, within the 900KB budget; full-resolution drawings remain on demand.
- Removed the obsolete 23-book grid arrangement and its unused visual helper. Added balanced-layout and key/ink/return timing unit coverage, plus browser coverage for connected state, paging/search, touch/keyboard, delayed/failed assets, geometry, motion preferences, and enlarged typing.
- Expanded CI to Chromium, Firefox and WebKit. Kept the CDP pinch test Chromium-specific while running mobile layout/dialog checks across engines.
- Updated README, the canonical design system, illustration provenance, and this change log. Replaced the outdated root green design document with a link to the current specification.
- No changes to the Notion schema, book metadata, approved homepage copy, essay content or public contact destinations.
- Verification: strict production build and eight unit tests passed. Exercised the browser suite in Chromium, Firefox and WebKit, including responsive layouts, connected previews/selections, held or failed material downloads, and mechanical typing/replay. Reviewed desktop, tablet, phone and enlarged drawing renders.
- Split gallery checks by page after the CI software renderer exceeded the combined multi-page time limit; kept a separate timeout on each illustration click. Verified the deployed desktop/phone library, search, selection, typing, zoom and standalone SVG on the custom domain without page errors.

## December 1, 2026 — Minimal personal site and physical bookshelf

This release implements the agreed redesign and replaces the previous multi-section portfolio. The design references were Fazenda and Ish Singh; the final direction is centered EB Garamond, a single blue interface, concise resume-based copy, handwritten writing titles, and a physical bookshelf.

### Homepage and identity

- Replaced the hero, Macintosh graphic, featured-content blocks, and extra navigation with a centered introduction.
- Use the name once on the homepage, without a redundant logo.
- Added “Brazilian. Based in New York.” and the agreed two-line Columbia/AI-projects update. Removed the “I build products and the systems behind them” positioning line.
- Reduced previous work to company names and short company descriptions: DJ FleetworX, Riza, Stark Infra, and 486 Capital.
- Corrected the FleetworX spelling and added small arrow links to the supplied company websites; the 486 Capital arrow points to Vectis.
- Styled “Previously” as a small italic heading.
- Added the MSc Finance at National University of Singapore and BA Economics at IBMEC, Rio de Janeiro, with a clear gap after professional experience.
- Kept private side projects out of the public links and retained the concise “Building AI projects on the side” wording.
- Added a small name-click lettering-guide interaction, dismissible by Escape or loss of focus.
- Centralized navigation/contact data in `src/data/site.ts`.
- Footer now contains Writing, Books, Email, LinkedIn, and Strava, using the exact supplied destinations.

### Shared design and assets

- Changed the green visual system to cobalt `#2146ad` on white.
- Self-hosted EB Garamond regular/italic and Allura, including their open font licenses.
- Reworked typography, whitespace, responsive containers, header, footer, and article layout spacing.
- Removed newsletter signup UI from the writing index and articles; existing writing content remains unchanged.
- Replaced the favicon with a blue serif C and regenerated a lightweight 1200 × 630 social-sharing image in the new typography.
- Updated default description, canonical URL, absolute Open Graph/Twitter metadata, font preload, theme color, and RSS discovery.
- Added a skip link, consistent keyboard focus indicators, semantic landmarks, and reduced-motion handling.
- Removed the old page-transition/analytics initialization from the shared layout. Existing article referral tracking and backend endpoints remain unchanged.

### Writing

- Replaced writing cards with year-grouped title/date rows.
- Use Allura for naturally slanted handwritten titles and a stable, individual muted ink color per existing essay.
- Keep dates, navigation, and article prose in EB Garamond.
- Preserve all ten published MDX articles, draft exclusion, their URLs, and RSS.
- Added an “All writing” return link to articles.

### Bookshelf interface

- Replaced the year-grid book list with a responsive physical shelf: wood planks, cloth/paper textures, varied colors, binding bands, motifs, heights, and widths.
- Render titles and authors as accessible text. Long titles run along the spine; hover/focus reveals the full identity, also available in the index and details.
- Keep book positions stable when filtering. Matches pull forward; nonmatches dim. Hover, keyboard focus, and selection bring a book forward.
- Added six broad subject controls and a searchable “All subjects” dialog for detailed topics.
- Added single-year selection, separate Reading/Undated filters, intersecting title/author search, result counts, clear filters, and useful empty states.
- Added a persistent searchable desktop index and detail card; mobile uses an index dialog and bottom detail sheet.
- Detail views display title, author, reading state/year, audiobook state, subject, short blurb, and Goodreads destination.
- Added shelf/list modes and a complete no-JavaScript list with descriptions and links.
- Added keyboard arrow movement on the shelf, native dialog focus containment, Escape/outside-click dismissal, and focus restoration.
- Prevented the desktop index from taking keyboard focus automatically on page load.
- Added reduced-motion behavior and checked layouts at 320, 390, and 1440 pixels.

### Book database and Notion

- Recovered the initial 109-entry live-site catalog, then replaced it with a fresh Notion snapshot of 122 published entries.
- Publish 121 `Read` entries and one `Reading` entry; leave queued/unpurchased records private.
- Preserve original identities, audiobook flags, rereads, dates, and five undated completed entries. Do not infer completion years.
- Added descriptions, a broad subject, detailed topics, and Goodreads destinations to all 122 entries.
- Added four fields to the existing Notion database: `Library subject`, `Library topics`, `Library blurb`, and `Goodreads`. Existing `Genre`, titles, authors, statuses, and dates were not overwritten.
- Saved a pre-change backup in ignored `.cache/notion-backups/`; applied enrichment and verified that repeating the dry run produces zero changes.
- Matched 120 book identities to Open Library and saved research references in `docs/book-catalog-research.json`. Two identities remain based on the original library. Descriptions are original editorial summaries, not personal reactions or quoted publisher text.
- Use 28 Goodreads book identifiers obtained from Open Library; the remaining 94 links are explicit Goodreads searches. Automated Goodreads inspection did not provide readable pages, so unverified direct IDs were not invented.
- Corrected research matches that pointed to adaptations or unrelated same-title books before enrichment.
- Added `src/lib/book-model.ts` for pure filtering, stable sorting, taxonomy, and deterministic binding design.
- Added `src/lib/books.ts` to merge Notion editorial values with saved metadata and fall back to the checked-in snapshot when live reads fail.
- Updated the Notion reader to accept a database ID directly or discover a child database from a parent page, support the new fields, and time out failed requests.
- Added CLI tools for dry-run/apply enrichment, snapshot refresh, and catalog validation. Apply fills missing fields only, checks schema compatibility, retries rate limits, and backs up before writing.
- Kept build-time Notion access read-only, showed the actual live-sync or snapshot date, and provided honest placeholders for future unannotated books.

### Removed routes and compatibility

- Removed the About, Strava dashboard, Across the World, and Projects/Tracklist page files.
- Added permanent Vercel redirects from their former URLs to the homepage, including nested project URLs. Live checks exposed Vercel’s separate handling of trailing slashes, so explicit trailing-slash variants were added too.
- Retained existing backend APIs, historical location data, old unreferenced components/assets, security headers, and location validation for compatibility.
- Removed map, training dashboard, private-project, and newsletter UI from the public navigation.

### Tooling, verification, and documentation

- Added Playwright and Prettier with Astro formatting support; updated the lockfile and formatting configuration.
- Added unit tests for intersecting filters, accent handling, topics, Reading versus Undated, nonmutating sorting, and stable spine design.
- Added six browser tests covering the homepage, all writing routes, shelf/list/search/filters, details, mobile focus restoration, no-JavaScript content, reduced motion, and narrow screens.
- Added catalog validation for unique IDs, identities, reading dates, metadata, subjects, and Goodreads URL/link-type consistency.
- Added a GitHub Actions workflow for unit checks, strict builds, and browser tests.
- Hardened the daily Vercel rebuild workflow with missing-secret detection, HTTP failure handling, and timeouts.
- Re-enabled the existing Scheduled Rebuild workflow after GitHub had disabled it for inactivity.
- Ignored local environment variants, Notion backups, browser traces, and test artifacts.
- Rewrote README with the actual site structure, editing instructions, Notion schema, maintenance commands, data-source limitations, testing, deployment, and rollback instructions.
- Local verification: catalog validation, retained location validation, unit tests, production build, and all six browser tests passed. Notion enrichment was verified with a zero-change follow-up dry run.

### Deployment record

The release uses GitHub `main` and the existing Vercel production integration for `lacerda.cl`. GitHub deployment statuses identify the production URL and commit. The daily Scheduled Rebuild workflow was confirmed active; its next run depends on the existing `VERCEL_DEPLOY_HOOK` repository secret.

Production checks on December 1 confirmed the new homepage, writing index/article, RSS, fonts, social image, and live Notion catalog on the custom domain. All 122 production books have descriptions and categories. A production browser check exercised search, book selection, mobile details, Escape, and focus restoration without JavaScript errors. The implementation also passed GitHub’s Site checks workflow.

### Follow-up — centered bookshelf and left-hand details

- Centered the desktop bookshelf between equal-width side columns.
- Moved the selected-book card to the left of the shelf and kept the searchable index on the right.
- Aligned the book count and shelf/list controls with the centered shelf.
- Gave the independent detail card and index more vertical room. Hid the selected spine’s redundant tooltip and simplified its Goodreads link label.
- Switched tablets at 1100 pixels and below to the mobile dialogs and bottom sheet so three columns never crowd the shelf.
- Updated the README and rechecked desktop alignment, tablet/mobile dialogs, filtering, and keyboard focus.

## December 1, 2026 — Living Library brand and expandable city drawings

- Applied warm textured paper and cobalt ink consistently to Home, Books, Writing, articles, dialog surfaces, browser theme color, and sharing artwork.
- Added a shared large, centered EB Garamond page-title style; retained colored Allura essay titles. The homepage name appears once; inner pages use a small name masthead with ink rules.
- Added individual, detailed illustrations of Rio de Janeiro, São Paulo, Singapore, Central Park and surrounding Manhattan, Paris, and a notebook/fountain pen. Created transparent full-resolution assets and smaller WebP thumbnails.
- Placed five cities in the homepage margins; writing, articles, and the library use related illustrations. Drawings flow below the content on smaller screens.
- Made every drawing a named, keyboard-accessible image link with an expanded viewer. Added 1×–6× zoom, button/keyboard/wheel controls, double-click, pinch, drag-to-pan, Fit drawing, and original-image access.
- Added native dialog focus containment, Escape/outside-click dismissal, focus restoration, background scroll locking, reduced-motion support, and readable image-load recovery. Kept direct image links working without JavaScript.
- Reworked the bookshelf into upright books and occasional horizontal stacks, preserving every catalog entry and filter position. Added warmer varied bindings, corner wear, subject-inspired line illustrations, leaning volumes, ribbons, and decorative tabs.
- Restyled book details as a paper library card with blue rules, a paperclip, graph-paper backing, and real reading records. Grouped explicit rereads without inventing dates, notes, or ratings.
- Removed article tag pills from the visible layout to keep the new typography quiet; retained the underlying frontmatter and article content.
- Added X to the shared footer at https://x.com/cnmlml.
- Added tests for shelf arrangement, reread records, drawing access, desktop zoom/pan, phone pinch, keyboard/focus behavior, image failure, and no-JavaScript image links.
- Updated README and added `docs/DESIGN_SYSTEM.md` to record colors, typography, assets, layout, and interaction rules.

### Reference-matched Living Library refinement

- Replaced procedural book surfaces with eight illustrated antique cloth/leather bindings in a shared WebP atlas, retaining live, accessible title/author text and subject motifs.
- Added the reference's leafy upper-left branch, upper-right hilltop village, porcelain vase, illustrated walnut shelf, and aged blank checkout card with graph-paper backing and a brass clip.
- Reduced each display to 23 books and three shelves, with larger upper-shelf volumes, smaller lower-shelf volumes, and horizontal stacks. Added Previous/More books navigation; retained all 122 published records in the full index and list.
- Curated the opening display around titles in the reference, using the actual catalog identities and authors. The Creative Act's detail card opens initially on desktop without moving keyboard focus.
- Made year, subject, and search controls compact. Broad subjects and detailed topics are in one dialog. Filters skip cases with no matches; the index opens the selected book's case automatically. Nonmatching books stay on their shelf and dim.
- Adapted to four-column phone shelves, a separate mobile index search, and the paper detail bottom sheet. Fixed horizontal title layout, drawing focus/scroll restoration, and full-resolution city aspect ratios.
- Regenerated the favicon and social-sharing image in the paper/cobalt identity; added a reproducible social-image script.
- Added browser coverage for shelf pagination and cross-case index selection; retained no-JavaScript access to the full catalog and drawing images.

### Verification

- Passed the strict production build with live Notion reads, six unit tests, and twelve browser tests.
- Checked Home, Books, Writing, and an article for horizontal overflow at 320, 390, 1024, 1151, and 1440 pixels.
- Validated all 21 optimized WebP files and the eight binding-atlas crop rectangles. Reviewed desktop and phone renders, the paper detail card, and the sharing image.

## December 1, 2026 — Unique Writing artwork and immediate shelf rendering

- Replaced Writing's repeated Paris drawing with a bespoke cobalt typewriter illustration. Added a short, finite typing sequence, carriage/caret movement, key highlights, and “One more draft” replay. It begins only after the artwork is loaded and visible, respects reduced motion, and remains a finished still without JavaScript.
- Kept full-size expansion and zoom for the new illustration, including a self-contained SVG of the finished typed page. Kept the notebook exclusive to Writing and the city drawings exclusive to Home; removed repeated ornaments from article pages.
- Removed the JavaScript visibility gate from the bookshelf. Initial HTML now contains the visible first case, selected book text and reading record, desktop index, and control layout. Handlers enable the controls without moving the shelves. Mobile details/index remain closed initially.
- Added shared inline material previews so books, planks, and the paper card already have their illustrated surfaces while detailed images download. Failed textures retain the preview rather than a broken-image icon.
- Derived smaller display images for bindings, shelf wood, and the library card: 370,290 bytes combined versus 1,347,240 bytes previously. Preloaded these route-specific assets, prioritized the atlas, and loaded the first vase eagerly.
- Retained original artwork files and added `scripts/optimize-library-artwork.mjs` to regenerate the display assets and embedded previews. Removed unused Notion IDs and bibliography source URLs from the client filter payload.
- Shared book-card presentation between build-time HTML and interactive selection. Preserved all 122 records, filtering, pagination, index, book details, reduced motion, and the no-JavaScript full catalog.
- Added regression coverage for delayed JavaScript and material loads at desktop/phone widths, stable shelf geometry after activation, failed textures, finite typing/replay, artwork uniqueness, and reduced-motion behavior. Updated README and the design-system record.
- Verification: strict build, six unit tests, and seventeen browser tests passed. Reviewed the typed drawing, expanded viewer, phone layout, and the library with scripts/textures blocked; checked 320, 390, 1024, and 1440-pixel layouts without horizontal overflow or browser errors.
