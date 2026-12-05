# frith.eu blog

Geraldo's personal blog. Astro (static output) + Keystatic editor (local storage, dev only) + GitHub Pages.

- The Keystatic integration is only loaded for `astro dev` (see `astro.config.mjs`), so `astro build` stays static. Keep it that way: no adapter, no server output.
- Content lives in `src/content/` (posts in `blog/`, about page in `pages/about.md`, settings in `site.json`). The Keystatic schema in `keystatic.config.ts` and the Astro schema in `src/content.config.ts` must stay in sync.
- Drafts (`draft: true`) are filtered out of production builds in `src/lib/posts.ts`.
- Theme tokens are at the top of `src/styles/global.css`, with a dark variant.
- DNS for frith.eu is at NameSilo. Its MX records point to Proton Mail: never remove them.

## Development

Start the dev server with `npm run dev` (port 4321). If the port is taken, pick another with `-- --port <n>`.

Docs: https://docs.astro.build and https://keystatic.com/docs
