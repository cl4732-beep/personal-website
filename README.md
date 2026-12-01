# Clemente Lacerda

A small personal website at **[lacerda.cl](https://lacerda.cl)**: a short introduction, writing, and an interactive bookshelf. Built with Astro 5 and deployed to Vercel from GitHub `main`.

The visual system uses white, cobalt blue (`#2146ad`), and self-hosted EB Garamond. Writing titles use Allura and individual ink colors. The bookshelf adds textured bindings and wooden shelves.

See [CHANGELOG.md](CHANGELOG.md) for the complete redesign record and [book-catalog-research.json](docs/book-catalog-research.json) for bibliography research notes.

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
- Bookshelf appearance: `src/components/BookSpine.astro` and `src/styles/bookshelf.css`.
- Bookshelf interaction: `src/scripts/bookshelf.ts`; filtering and sorting: `src/lib/book-model.ts`.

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

The six subjects are Fiction, Business & investing, Science & technology, History & biography, Life & philosophy, and Creativity & craft. Visitors see short labels; **All subjects** reveals the detailed topics. Year, subject/topic, and title/author search combine. Filtering preserves shelf positions: matching books pull forward and other bindings dim. The desktop shelf is centered between equal-width side panels, with book details on the left and the searchable index on the right. At 1100 pixels and below, the index uses a dialog and details use a bottom sheet. List view and a no-JavaScript catalog are also available.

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
npm test                 # Filter, undated/reading, sorting, and binding tests
npm run build:strict     # Catalog validation, retained location validation, production build
npx playwright install chromium  # Only if a usable system Chromium is unavailable
npm run test:e2e          # Runs against the built Vercel static output
```

Browser coverage includes the homepage links, all ten published article routes, combined filters, search/reset, topic selection, book details, mobile dialogs and focus restoration, list view, reduced motion, small-screen overflow, and the no-JavaScript catalog. CI runs these checks on pushes and pull requests. Playwright uses `/usr/bin/chromium` when present and its downloaded Chromium otherwise.

## Deploy and refresh

Push to GitHub `main` to trigger the existing Vercel production integration for `lacerda.cl`. The Vercel project must have the two Notion variables configured for live refresh; cloud development environment variables are separate from Vercel's settings. Without them the deployment still serves the saved catalog.

`.github/workflows/scheduled-rebuild.yml` requests a daily Vercel rebuild at 08:00 UTC through the existing `VERCEL_DEPLOY_HOOK` GitHub Actions secret. GitHub can disable scheduled workflows after repository inactivity. The workflow now fails clearly if the secret is missing or the hook returns an error. A manual run is available from GitHub Actions.

After deployment, verify the custom domain, `/books/`, `/writings/`, article URLs, RSS, and the retired-route redirects. To roll back the redesign, revert its commit on `main` and let Vercel redeploy; the additive Notion fields can remain without affecting the old reader.
