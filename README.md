# Clemente Lacerda

A personal website at **[lacerda.cl](https://lacerda.cl)** built as one room. Essays are records on the wall, books stand in the cabinet, and the window looks out on five painted places. Every address is a real page; moving between them moves the camera. Built with Astro 5 and three.js, and deployed to Vercel from GitHub `main`.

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

| Path                | Content                                                               |
| ------------------- | --------------------------------------------------------------------- |
| `/`                 | The whole room, with a label over each part                           |
| `/writings/`        | The record wall and a list of every essay                             |
| `/writings/<slug>/` | The essay beside the turntable. Existing MDX files and original URLs  |
| `/books/`           | The books in depth, a timeline by year, and a searchable list         |
| `/about/`           | The window: five places, what I do now, before, and contact links     |
| `/room.json`        | What the room needs to draw every essay and book, built with the site |
| `/rss.xml`          | Writing feed                                                          |

Previous Strava dashboard, travel-map, and project URLs permanently redirect home. About links to the personal Strava profile. Existing serverless APIs and their source remain in the repository for compatibility; they are not part of the redesigned navigation.

## Edit the website

- Introduction, places, companies and contact links: `src/data/site.ts`.
- Essays: `src/data/writings/*.mdx`; drafts remain excluded. Set `place` to have an essay change the window (Paris does).
- Record sleeves: `src/room/art.js`. An essay without its own sleeve gets a typographic one from its title.
- The room: `src/room/room.js` (furniture, light, camera), `view.js` (the window), `deep.js` (books in depth), `site.js` (pages, labels, search, keyboard, sound).
- Page markup and styles: `src/pages`, `src/layouts/RoomLayout.astro`, `src/styles/room.css`.
- Fonts: `public/fonts/`, with their licences. Window paintings: `public/room/`.
- Sharing images: `npm run build && npm run images:share` after adding an essay. They are photographs of the real pages.

Without WebGL 2, or without JavaScript, the same pages are plain documents. With reduced motion the camera cuts instead of moving. Append `?scale=0.4` to any address to draw the room at a lower resolution.

The components, engines, pictures and scripts of the earlier designs (paper and typewriter, painted stories, shelf library) are still in the repository but unused.

## Maintain the reading list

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
npm test                 # Catalog, book titles and data tests
npm run build:strict     # Catalog validation, retained location validation, production build
npx playwright install chromium  # Only if a usable system Chromium is unavailable
npm run test:e2e          # Chromium, against the built Vercel static output
npx playwright install --with-deps firefox webkit  # Optional local cross-browser setup
CROSS_BROWSER=1 npm run test:e2e   # Chromium + Firefox + WebKit
```

Browser coverage includes moving between rooms, back and forward, Escape, records and essays, the train, the evening slider, the books timeline and search, contrast, reduced motion, narrow screens, target sizes, missing WebGL, and pages without JavaScript. Checks that need 3D are skipped in a browser that has none. CI runs these checks in Chromium, Firefox and WebKit on pushes and pull requests. Playwright uses `/usr/bin/chromium` when present and its downloaded Chromium otherwise.

## Deploy and refresh

Push to GitHub `main` to trigger the existing Vercel production integration for `lacerda.cl`. The Vercel project must have the two Notion variables configured for live refresh; cloud development environment variables are separate from Vercel's settings. Without them the deployment still serves the saved catalog.

`.github/workflows/scheduled-rebuild.yml` requests a daily Vercel rebuild at 08:00 UTC through the existing `VERCEL_DEPLOY_HOOK` GitHub Actions secret. GitHub can disable scheduled workflows after repository inactivity. The workflow now fails clearly if the secret is missing or the hook returns an error. A manual run is available from GitHub Actions.

After deployment, verify the custom domain, `/books/`, `/writings/`, article URLs, RSS, and the retired-route redirects. To roll back the redesign, revert its commit on `main` and let Vercel redeploy; the additive Notion fields can remain without affecting the old reader.

Asset provenance is recorded in [docs/illustration-assets.md](docs/illustration-assets.md). Update [CHANGELOG.md](CHANGELOG.md) for each release and verify the custom domain after deployment.
