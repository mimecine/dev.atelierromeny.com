# Atelier Romeny

Portfolio site for the painter Edlef Romeny (1926–2017), with his paintings and prints.

Built with Astro 7, Tailwind CSS 4 and Alpine.js. Content is edited in [Sveltia CMS](https://github.com/sveltia/sveltia-cms) at `/admin`. The site runs as a Cloudflare Worker, and every page is prerendered at build time.

## Commands

Bun is the package manager and script runner.

| Command | What it does |
| :-- | :-- |
| `bun install` | Install dependencies |
| `bun dev` | Dev server at `localhost:4321`. Images are served unoptimised (see *Gotchas*) |
| `bun run build` | Production build to `dist/` |
| `bun run cf:preview` | Build and run it locally in Wrangler, as it runs on Cloudflare |
| `bun run deploy` | Build and deploy by hand (normally not needed, see *Deploying*) |
| `bun run match-photos <folder> [ids.txt]` | Photo matcher, see *Adding new photos of works* |
| `bun run apply-photos <folder> [--write]` | Import matched photos into the site |

## Deploying

Cloudflare is connected to the GitHub repo, so every push to `main` builds and deploys. Edits saved in the CMS are commits to `main` too, so pull before working locally.

## Content

Everything is in `src/content/`, and each part can be edited in the CMS:

| Path | What it holds |
| :-- | :-- |
| `works/*.md` | One file per work: `id` (inventory number), title, year, size, location, `images`, `thumbnail`, `collections` |
| `collections/*.md` | Named groups of works. Each has its own page at `/<collection>` and its works at `/<collection>/<work>` |
| `pages/*.md` | Free pages such as `bio.md`, served at `/<page>`. A page's `image` floats to the right of its text |
| `photos/*.md` | Photos with a title, caption, optional date and a description (the text), at `/photos/` and `/photos/<slug>/`, newest first. Images go in `src/media/photos`. Not in the menu yet |
| `settings/*.yml` | One file per entry under Settings in the CMS: `home.yml` (Home Sections), `navigation.yml` (the menu), `footer.yml` (footer links, copyright), `parameters.yml` (password, pricing, SEO & analytics) |

A few notes on works:

- **Thumbnail:** `thumbnail` picks which image appears in grids, search results and link previews: 1 is the first of `images`, 2 the second, and so on. The work page opens on that image, with the strip below in the saved order.
- **Addresses:** each work's canonical page is `/works/<slug>/`: search results, the sitemap and saved works link there, and its collection pages point their canonical link at it. `/_works/<slug>/` is the same page for browsing all works and is never indexed. `/works/` itself redirects home.
- **Cleanest:** `cleanest` is the path of the photo the measuring and detail scripts use (`measure_prints.py`, `make_details.py`), often a hidden one. Set it with the Cleanest checkbox in the table view's image viewer.
- **Old image:** `old_image` keeps the photo a work had before it was reshot. It's shown only when the work has no `images`.
- **Images:** the main photo comes first. Hide any of them with `hidden_images`; they stay in the files.
- **Detail:** the last of `images`, named `<slug>-detail.webp`, is the artwork alone: cut out of its photo, straightened, without frame or mat.
  - `scripts/make-details` (`make_details.py`) makes it from the work's `cleanest` photo if set (even a hidden one), otherwise from the chosen thumbnail photo.
  - **Outlines:** prints use `measure_prints.py`'s sheet and image detection; paintings use rembg, or the backdrop colour for close-ups on a plain background.
  - **Frames:** they're trimmed at the deepest straight line found on at least three sides.
  - **Review first:** run with `--review <folder>` for contact sheets. Doubtful results (CHECK) aren't written unless `--include-flagged`.
  - **Second pass with a margin:** `scripts/make-details-margin <folder of large photos> [--prints] --out <folder> [--review <folder>] [--margin 5]` finds the same outlines but keeps `--margin` percent of the surroundings on every side (no frame trimming) and writes `<name>-margin.webp` (up to 5000px) to the output folder, leaving the repo alone; doubtful ones are written as `-margin-check.webp`. Meant as input for the corner cropper.
  - **Hidden for now:** `HIDE_DETAILS` in `src/lib/works.ts` keeps detail images off the site (work pages, grids, search) while the crops are redone; set it to `false` to show them again. The `?detail` grid view and the admin tools still see them. A work whose only image is its detail shows its `old_image` meanwhile.
  - **Works never reshot:** where a work only had an old photo, its detail is its only image and the photo moved to `old_image`, so old photos stay out of sight.

### Front page sections

Set in *Settings → Home Sections*. Each type has its own component in `src/components/sections/`:

- **Selected Works:** hand-picked works, in the order chosen, in 2–6 columns.
- **Collection:** a collection's works in 2–6 columns, ordered by title, newest or oldest.
  - "Number of works" limits how many are shown, with a "See all" link (its text can be changed).
  - Older sections may use "Max rows" instead.
- **Tag:** the works with a tag, with the same options as Collection. "See all" goes to the tag's page.
- **Featured Work:** one work shown large, with title, year and size and an optional text, image on the left or right.
- **Carousel:** 1–3 images visible at a time, with a height and optional autoplay.
  - **Autoplay:** pauses on hover, stops once a visitor uses the arrows, and stays off for visitors whose device is set to reduce motion.
- **Large Image:** a left-aligned image with an optional caption and link.
- **Text & Image:** an image beside text, on the left or right.
- **Free Content:** markdown text in 1–3 columns. Images inside the text are optimised.
- **Quote:** a large quotation with who said it.
- **Call to Action:** a heading, text and a button (e.g. "Write to Marco").
- **Divider:** a line or extra space (small, medium or large).

The work grids share `WorksGrid.astro`; cards link to each work's `/works/<slug>/` page, or the collection's own pages for Collection sections.

### Media

| Folder | Holds |
| :-- | :-- |
| `src/media/works/` | Images of works |
| `src/media/assets/` | Everything else: page, settings and collection images |

- **Paths:** content stores images as `/src/media/…`, the form Sveltia writes by default.
- **Frontmatter and settings:** `image()` fields resolve these paths directly. For settings, `src/lib/media.ts` does the same job.
- **Images inside markdown text:** these are handled by a satteri plugin, `src/lib/satteri-image-path-fix.js`.
- **Format:** everything is WebP. Sveltia converts uploads to WebP at a maximum of 3000px.

### Search

Search uses [Pagefind](https://pagefind.app), built into `dist/client/pagefind` at build time. Pages opt in to being indexed with `<Layout searchable>`:

- **Works:** indexed once each, at their `/_works/` address.
- **Collections and pages:** indexed as well.

`<SearchMeta>` gives each indexed page its result title and type, and an `<img data-pagefind-meta="image[src]">` on the page gives it a thumbnail.

The search page (`src/pages/search.astro`) renders its own results. It lists collections first, then pages, then works, pages through them, and keeps `?q=` in the URL, so Back returns to the same results.

### Search engines

Only the collections linked from *Settings → Navigation* are open to search engines, along with the works shown under those collections, the home page and the markdown pages. Every other collection, the `/_works/` and `/works/` duplicates, Search and Saved are marked `noindex` (see `isMenuCollection` in `src/lib/settings.ts`). The collections' own "Shown In Menu" flag isn't used for this. The same pages are listed in `/sitemap.xml` (submitted in Google Search Console), and `robots.txt` points to it.

**For search engines and AI agents** (all built from the same rule: menu collections and published pages only, and never location, note, rating or price):

- **Structured data and titles:** `src/lib/artist.ts` holds the facts about the painter; home, bio and work pages carry schema.org JSON-LD.
- **`/sitemap.xml`** lists each work's picture, **`/llms.txt`** is a plain-text guide for agents, **`/catalogue.json`** is the whole public catalogue (`src/lib/catalogue.ts`).
- **`/mcp`** (`src/pages/mcp.ts`) is a public, read-only MCP server: `search_works`, `get_work`, `get_artist`. Add it in Claude Code with `claude mcp add --transport http atelier-romeny https://atelierromeny.com/mcp`.
- **AI crawlers** are allowed or blocked in the Cloudflare dashboard, not in this repo (Cloudflare adds its own rules to `robots.txt`).

## Edit links

When this browser is signed in to Sveltia (GitHub or local folder), every page shows a small "Edit" link at the top right, straight to its entry in the CMS:
- **work pages:** the work
- **markdown pages:** the page
- **home page:** Settings
- **collection pages:** the collection

Pages without an entry link to the CMS itself. Visitors never see it (`src/lib/cms-link.ts`; pages pass `cmsPath` to the layout), and it's left out when printing.

## Straighten & crop

`/admin/crop/` (the "Straighten & crop" link next to "Collection order" in the CMS) opens one of a work's photos (or a file from your computer, or one dropped on the page). Drag the four numbered corners onto the painting's corners (scroll to zoom, drag the background to move, arrow keys nudge the selected corner, keys 1-4 select one; a magnifier shows the corner), and the page flattens the quad with a perspective warp, in the browser, with a live preview. "Save as an extra photo" writes `<slug>-crop.webp` to `src/media/works/` and inserts it into the work's `images` just before the detail, as one commit; nothing on the site changes until you pick it as the detail. Corner positions are remembered per photo in the browser. In the table view, works have a **Detail** column (the detail is the last of `images` when named `…-detail.webp`; there is no separate field): click it to see the detail, or "Make a new detail from another photo…" to open the same cropper, with "Use as the detail" (added as the last image) or "Add as an extra photo"; both are staged and saved with the table's Save. Code: `src/admin-table/cropper.ts` (the tool), `crop.ts` (the page).

## CMS previews and admin tabs

- **Preview panes in Sveltia:** works, pages, photos and collections have a preview pane (the "preview" option in `public/admin/config.yml`) built from the site's own pages: `src/pages/cms-preview/<name>.astro` (work, page, photo, collection) are rendered by Astro with the real Layout, so they follow the site's CSS and markup. `src/cms/preview-render.ts` fetches a template, copies its stylesheets and page classes into the preview, and fills the placeholders (`data-field`, `data-field-src`, `data-field-html`, `data-list`, `data-if`) with the entry; values the site works out itself (the main image, the thumbnail strip without hidden or detail images, the info line) are `_`-prefixed fields made in `derive()`. Sveltia's side is `src/cms/previews.ts`.
- **Sveltia is bundled:** `/admin/` is `src/pages/admin/index.astro`, which imports `@sveltia/cms` from npm (so the previews can be registered) and reads `/admin/config.yml`. To update Sveltia, bump `@sveltia/cms` in `package.json`; there's no CDN pin any more. Settings files (home sections, navigation…) have no preview.
- **Preview tab for the table view:** the 👁 on a table row opens `/admin/preview/` (its own tab) showing that entry in the same template, including unsaved edits, which the table view sends over a BroadcastChannel as you edit (`src/admin-table/preview-tab.ts`). Images not built yet go across as data URLs.
- **Named tabs:** the admin pages set `window.name` (`sveltia`, `table_view`, `order_view`, `crop_view`, `preview`) and every link between them uses the matching `target`, so each always opens in, and reuses, the same tab. That includes the site's "Edit" button.
- **Grid columns:** Settings > Parameters > Appearance > Grid columns: 3 (the default), 4 or 5 columns from the lg breakpoint up, or Fluid (the full width of the window, as many 260px columns as fit). It applies to collection, tag and Saved pages, as a class on `<html>` (`grid-3`, `grid-4`, `grid-5`, `grid-fluid`); the rules are in `global.css`. Text above the grid keeps its reading width.

## Theme

Settings > Parameters > Appearance > Theme (`appearance.theme` in `parameters.yml`): **Plain** (the default; also when the setting is missing) has no background texture, no shadow on the logo and no separate logo transition between pages (it fades with the page). **Paper** is the earlier look: the paper tile background, the sunk-in logo and the logo's own transition. The layout puts `theme-plain` / `theme-paper` on `<html>`; the rules are in `src/layouts/Layout.astro`.

## Collection order

`/admin/order/` (the "Collection order" link next to "Table view" in the CMS) is a grid of a collection's works to drag into order, with "to top" / "to end" buttons and A–Z / Newest / Oldest to start over from. A work's title opens it in the CMS (new tab). Saving writes the collection's `order` (work slugs) and `sort: manual` in one commit; it uses the table view's storage (`backend.ts`). Code: `src/admin-table/order.ts`.

- The collection's own page, its work pages' previous/next links, and a home "Collection" section set to Order › Manually all follow `order`. Works missing from `order` come last, by title; switching Sort back to "By title" keeps the list.

## Table view

`/admin/table/` edits the folder collections (works, collections, pages) as a spreadsheet, next to Sveltia. The "Table view" link is at the bottom left of the CMS. Code is in `src/admin-table/`.

- **Storage:** it works with whatever Sveltia is signed in with (`backend.ts`).
  - **GitHub:** it uses Sveltia's token (localStorage `sveltia-cms.user`), and each save is one commit.
  - **Local repository:** it opens the folder Sveltia was given. Sveltia keeps that folder's handle in IndexedDB (`github:<owner>/<repo>` › `file-system-handles` › `root_dir_handle`). Chrome asks for permission once, files are written directly, and you commit them yourself.
- **Columns:** they come from `public/admin/config.yml`, so new fields show up automatically.
  - Choose which are shown with "Columns", drag a header to reorder, and drag its right edge to resize. All three are remembered per collection; "Columns" also has a reset.
  - Settings that only the table view uses (Sveltia never sees them) are in `src/admin-table/settings.ts`. For works:
    - the image fields only offer that work's own images (the ones it references, plus media files named after it), and uploads from there are named after the work
    - `thumbnail` is shown as a chooser over the work's images, still stored as a number
- **Editing by field type:**
  - text and numbers: click to edit, Enter to save
  - yes/no fields: checkboxes, showing the field's default when the file has no value
  - relations: chips with × and a + picker
  - images: drop files on the cell, or click + (or the image) to pick from the media browser. Uploads are converted to WebP, at most 3000px, like Sveltia's.
  - lists of images: drag to reorder
  - fields it can't edit are shown read-only; edit those in Sveltia
- **Rich text:** markdown fields open a WYSIWYG editor in a dialog (`richtext.ts`). It's built on Lexical, the editor Sveltia uses, and has a Markdown tab for the source.
  - **Images:** they're kept as their own node, so `![alt](src "caption")` survives editing, and images can be dropped in.
  - **Unchanged text:** it's written back exactly as it was. Italics are written as `_text_`.
- **Saving:** "Save" (or Cmd/Ctrl+S) writes all edits and uploads together. Edited files are checked first: on GitHub it retries if only unrelated files changed, and otherwise (or locally) it says which entries changed elsewhere.
- **Media browser:** the "Media" button, or + on an image cell, opens the media folders from the config.
  - It searches by file name, shows a thumbnail grid, and uploads files dropped on it.
  - Uploads made there are saved with the next Save, even if no entry uses them yet.
- **Filters:** Tags, Categories and Collections dropdowns sit next to the search box (`FACETS` in `settings.ts`).
  - They list every value with a count, plus "(none)".
  - Several tags or collections must all match; several categories match any of them.
  - Active filters are remembered per collection; × clears one.
- **Thumbnail size:** S / M / L in the toolbar (remembered in this browser). Image columns you haven't resized grow with it; Large uses the 720px previews where the build has them.
- **Hover preview:** hovering an image shows a larger version below it. It ignores the mouse, so clicks still go through.
- **Caching:** loaded collections are kept in this browser (IndexedDB `atelier-table`), so the table opens instantly from the cached copy, then refreshes.
  - **On GitHub:** a refresh compares Git object ids and downloads only files that changed.
  - **Your edits:** entries you've already edited aren't replaced by a refresh; saving reports any clash.
- **Thumbnails:** they load only as they come near the screen.
  - **Live site:** they come from `/admin/thumbs.json`, built with the site (240px thumbnails and 720px previews).
  - **Everywhere else** (images newer than the last build, local folders, `bun dev`, where that list is empty because dev doesn't resize images): the browser reads the image and shrinks it to 240px itself, a few at a time.
- **Missing features:** it doesn't create or delete entries; do that in Sveltia (each row's ↗ opens it there).

## Photos (pictures of Edlef)

`scripts/make_pictures.py` turns phone shots of old photo prints on the linen backdrop into the Photos section's images. It finds each print, straightens it, keeps about 6% of linen around it as a mat (`--margin`), rotates it upright and saves a WebP of at most 3000px to `src/media/photos`.
- **Rotation:** set by hand in `scripts/pictures-rotate.json`, degrees clockwise per file.
- **Review first:** `--review <folder>` writes a numbered contact sheet.
- **Originals:** the phone originals are kept out of git, in `match/photo-originals`.
- **In the grids:** collection pages mix in a random photo after every N works (*Settings → Parameters → Photos in grids*, 0 = off). Landscape photos span two columns, portrait ones one. The all-works page has none.

## Adding new photos of works

For a batch of reshot paintings:

1. **Start the matcher.** `bun run match-photos path/to/photos ids.txt` opens a local page at `localhost:4455`.
   - **The id list:** one inventory number per line, in the order the paintings were shot. It's only needed the first time.
   - **Sequence view:** shows each id's current photo next to the next new photo. Use Enter to match, A for an extra image, N for a new work without an id (such as a print), and Z to undo.
   - **Grid view:** puts unmatched ids and unmatched photos side by side, to match by dragging.
   - **Saving:** progress is saved to `matches.json` in the photo folder.
2. **Preview the import.** `bun run apply-photos path/to/photos` is a dry run that shows what will happen.
3. **Import.** `bun run apply-photos path/to/photos --write` does it:
   - Photos are copied into `src/media/works/` as `<id>-<title>.webp`, at a maximum of 3000px.
   - Each work's previous image moves to `old_image`.
   - Matched works are added to the `new-paintings` collection.
   - Works made with N become untitled `print-NNN` works in the `prints` collection.

   Running it again is safe.

If the camera files are large, `bun scripts/photo-matcher/to-webp.ts <folder>` replaces them with 3000px WebP copies and updates `matches.json`. **It deletes the originals**, so keep a copy elsewhere.

## Password protection

A simple password screen is set in *Settings → Parameters → Password*: on or off, the password, how many days it's remembered, and optional text. Changing the password logs everyone out.

It keeps casual visitors out while the site is being built. It is not real security, because the password is in the page source.

## Image scripts

The Python scripts in `scripts/` each have a launcher you can run directly. On first use, `scripts/py` creates `scripts/venv` and installs `scripts/requirements.txt` (about a minute); it reinstalls when that file changes. Pass `--help` for options.

| Launcher | Does |
|---|---|
| `scripts/measure-prints` | Measures prints in their photos and writes image and sheet sizes (cm). Calibrate first with `--calibrate`. |
| `scripts/make-details` | Makes each work's detail image (the last of `images`). |
| `scripts/straighten-paintings` | Removes the background from painting photos and warps them flat. |
| `scripts/process-paintings`, `scripts/deskew-and-crop`, `scripts/straighten-painting` | Older crop and straighten experiments. |

Any other script runs the same way: `scripts/py some_script.py --flag`. Running `scripts/py` on its own just sets up or updates the environment.

## Gotchas

- **Every page must be prerendered** (`export const prerender = true`). Pages using `Layout.astro` render markdown with satteri, and sharp optimises the images. Neither can run inside the Cloudflare Worker, so a server-rendered page using the layout breaks the build.
- **`bun dev` doesn't optimise images.** sharp can't run in the dev server's Worker sandbox, so it uses a passthrough image service. The real build uses sharp.
- **Incremental builds** (`experimental.incrementalBuild`) reuse pages whose `cacheKey` hasn't changed. If built pages look stale, delete `dist`, `node_modules/.astro` and `node_modules/.vite` and build again.
- **Some elements survive page changes.** The password overlay and logout link use `transition:persist`, so they carry over when the ClientRouter swaps pages instead of flashing on every navigation.
- **Old scripts:** the older `.js` files and the Python scripts without a launcher in `scripts/` are leftovers from earlier image clean-ups and aren't part of any current workflow.
