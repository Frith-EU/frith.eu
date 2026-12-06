# frith.eu blog

Geraldo's personal blog. Astro (static output) + Keystatic editor (local storage, dev only) + GitHub Pages.

- The Keystatic integration is only loaded for `astro dev` (see `astro.config.mjs`), so `astro build` stays static. Keep it that way: no adapter, no server output.
- Content lives in `src/content/` (posts in `blog/`, about page in `pages/about.md`, settings in `site.json`). The Keystatic schema in `keystatic.config.ts` and the Astro schema in `src/content.config.ts` must stay in sync.
- Drafts (`draft: true`) are filtered out of production builds in `src/lib/posts.ts`.
- The theme is the frith brand: follow the `frith-brand` skill. `src/styles/frith/` is a copy of the brand's `css/` and `fonts/web/` (never edit it here; update the brand and copy again). `src/styles/global.css` maps the blog onto it; light/dark come from `light-dark()` in the tokens. Code highlighting uses Shiki's `css-variables` theme mapped to brand tokens.
- `app/` is a local, frith-themed blog manager (small Node server + vanilla JS page; its only libraries are `yaml`, `micromark` and `micromark-extension-gfm`, in devDependencies). It reads and writes the same files as Keystatic, so any field added to the content schema must be added there too (`postData()`/`saveSite()` in `app/server.mjs` and the forms in `app/app.js`). It listens on 127.0.0.1:4319 only; Publish commits only `src/content` and `src/assets/blog`. `app/install.sh` creates the app-menu entry (`~/.local/share/applications/eu.frith.blog.desktop`). Never open its window when testing (Geraldo doesn't want windows flashing): use `app/frith-blog --server-only` and headless screenshots.
- Brand version: the 2026-12-06 "early web, carried forward" update (bevels, purple `visited`, `f-connect`, dithered `f-photo`, `f-stamp`, `f-log`, `f-ring`, 88x31). Page layout is the blog's own. Geraldo wants frith.eu to feel like a personal homepage (the vibe of onio.club, advelos.moe and their neighbours, not their decoration): the whole site is one raised paper frame on the tile colour, with the wordmark header, a left column (menu box + 88x31 box) on every page, and grooved boxes with mono titles (`.box`, `.box-title` in global.css). Home: welcome (intro + profile picture), latest posts, lately, what's new, neighbours. Reading pages keep the 680px column. On phones the frame goes edge to edge and the menu becomes one row. Never add the dropped ideas (browser chrome/location bar/status bar/index pane, green-bar paper, CRT dark mode, farm words, finger/.plan box, mascot, GeoCities kitsch), and no "geraldo here" presence light: Geraldo dislikes it. Sounds stay off the site unless the visitor presses something.
- Photos: `tools/photos.mjs` is a JS port of `dither()` in the brand's frith.py, reading its colours from `src/styles/frith/css/generated/frith-tokens.css`. `tools/astro-photos.mjs` dithers on `astro dev`/`build` (and on new files during dev) and adds an mdast plugin to Astro's default Sätteri Markdown processor that turns a photo on its own line into an `f-photo` `<picture>` (light/dark). Output goes to `public/photos/` (git-ignored, pruned). The app dithers on upload and its preview uses the same `photoHtml()`.
- `site.json` has `lately` and `news` fields (the Lately box and the What's new lines). Like every content field it lives in three places: `keystatic.config.ts`, `app/server.mjs` (`saveSite()` writes only known fields) and the app form (`app/app.js`). The links page (`src/content/pages/links.md`) is a Keystatic singleton and part of the app's Site view.
- *last changed* dates use `git log` (`src/lib/changed.ts`), so the Pages workflow checks out with `fetch-depth: 0`.
- DNS for frith.eu is at NameSilo. Its MX records point to Proton Mail: never remove them.

## Development

Start the dev server with `npm run dev` (port 4321). If the port is taken, pick another with `-- --port <n>`.

Docs: https://docs.astro.build and https://keystatic.com/docs
