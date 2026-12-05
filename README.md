# frith.eu

My blog. Built with [Astro](https://astro.build), edited with [Keystatic](https://keystatic.com), hosted for free on GitHub Pages.

## Write

```sh
npm run dev
```

Then open the editor at <http://localhost:4321/keystatic>. The site itself runs at <http://localhost:4321>.

- **Posts**: new posts start as drafts. Drafts show locally but are never published. Untick **Draft** to publish.
- **About page** and **Site settings** (title, your name, home page intro) are under **Site**.
- Everything the editor saves is a plain Markdown or JSON file in `src/content/`. You can also write posts by hand in `src/content/blog/`.

## Publish

Commit and push to `main`. GitHub Actions builds the site and publishes it to <https://frith.eu> in about a minute.

## Change the look

- Colours, fonts and spacing: `src/styles/global.css` (the tokens at the top).
- Header and footer: `src/components/Header.astro`, `src/components/Footer.astro`.
- Post page: `src/layouts/BlogPost.astro`.

## Files

| Path | What it is |
| --- | --- |
| `src/content/blog/` | Posts (Markdown) |
| `src/content/pages/about.md` | About page |
| `src/content/site.json` | Site title, description, your name, home intro |
| `src/assets/blog/` | Images used in posts |
| `keystatic.config.ts` | Editor fields |
| `public/CNAME` | Custom domain for GitHub Pages |
