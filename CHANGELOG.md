# Change log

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
