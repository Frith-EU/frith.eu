# frith.eu

My blog. Built with [Astro](https://astro.build), edited with [Keystatic](https://keystatic.com), hosted for free on GitHub Pages.

## Write

Open **frith blog** from the app menu. It's a small app on this computer for writing posts, editing the site settings and about page, and publishing. New posts start as drafts.

- **Posts**: write in Markdown, switch to **Preview** to see it styled, **Add image** to put a picture in the text. **Ctrl+S** saves.
- **Site**: site title, your name, home page intro and the about page.
- **Publish**: checks that the site builds, saves a version (a git commit of `src/content/` and `src/assets/blog/` only) and pushes it to GitHub. Until the blog is on GitHub it only saves the version.

Set it up on a new computer with `app/install.sh` (adds the menu entry; run it again if the folder moves). From a terminal: `app/frith-blog`. The app lives in `app/`, runs on <http://127.0.0.1:4319> and stops by itself about 10 minutes after you close its window (or right away: right-click the menu entry, **Stop the app**). Logs: `journalctl --user -u frith-blog-app`.

The Keystatic editor still works as well: run `npm run dev` and open <http://localhost:4321/keystatic>. The site itself, drafts included, runs at <http://localhost:4321>.

- **Posts**: new posts start as drafts. Drafts show locally but are never published. Untick **Draft** to publish.
- **About page** and **Site settings** (title, your name, home page intro) are under **Site**.
- Everything the editor saves is a plain Markdown or JSON file in `src/content/`. You can also write posts by hand in `src/content/blog/`.

## Publish

Commit and push to `main`. GitHub Actions builds the site and publishes it to <https://frith.eu> in about a minute.

## Change the look

The site uses the frith brand (sage line, Instrument Serif/Sans, IBM Plex Mono, light and dark following the system).

- Brand colours, fonts and components: `src/styles/frith/`, a copy of `css/` and `fonts/web/` from the frith brand project (`/home/geraldo/.t3/projects/frith-brand`). Don't edit it here: change the brand there, run its `build.py`, and copy both folders again.
- Blog-specific tweaks: `src/styles/global.css`.
- Logo: `src/components/Logo.astro` (the brand's "frith blog" lockup). Favicons and the link preview card (`public/og.png`) also come from the brand.
- Header and footer: `src/components/Header.astro`, `src/components/Footer.astro`.
- Post page: `src/layouts/BlogPost.astro`.

## Files

| Path | What it is |
| --- | --- |
| `src/content/blog/` | Posts (Markdown) |
| `src/content/pages/about.md` | About page |
| `src/content/site.json` | Site title, description, your name, home intro |
| `src/assets/blog/` | Images used in posts |
| `app/` | The frith blog app (server, page, launcher, installer) |
| `keystatic.config.ts` | Keystatic editor fields |
| `public/CNAME` | Custom domain (the real setting is in the repo's Settings → Pages) |
