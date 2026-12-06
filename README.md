# frith.eu

My blog. Built with [Astro](https://astro.build), edited with [Keystatic](https://keystatic.com), hosted for free on GitHub Pages.

## Write

Open **frith blog** from the app menu. It's a small app on this computer for writing posts, editing the site settings and about page, and publishing. New posts start as drafts.

- **Posts**: write in Markdown, switch to **Preview** to see it styled, **Add image** to put a picture in the text. **Ctrl+S** saves.
- **Site**: site title, your name, home page intro (the welcome box), *Lately*, the *What's new* log, the about page and the links page.
- **Publish**: checks that the site builds, saves a version (a git commit of `src/content/` and `src/assets/blog/` only) and pushes it to GitHub. Until the blog is on GitHub it only saves the version.

Set it up on a new computer with `app/install.sh` (adds the menu entry; run it again if the folder moves). From a terminal: `app/frith-blog`. The app lives in `app/`, runs on <http://127.0.0.1:4319> and stops by itself about 10 minutes after you close its window (or right away: right-click the menu entry, **Stop the app**). Logs: `journalctl --user -u frith-blog-app`.

The Keystatic editor still works as well: run `npm run dev` and open <http://localhost:4321/keystatic>. The site itself, drafts included, runs at <http://localhost:4321>.

- **Posts**: new posts start as drafts. Drafts show locally but are never published. Untick **Draft** to publish.
- **About page** and **Site settings** (title, your name, home page intro) are under **Site**.
- Everything the editor saves is a plain Markdown or JSON file in `src/content/`. You can also write posts by hand in `src/content/blog/`.

### Photos

Add a photo the normal way (**Add image** in the app, or the image button in Keystatic). The site never shows the original: it shows a dithered version in the frith palette (the dots of an old GIF, light and dark) in a sunken frame, 640px wide. Put the photo on a line of its own; the text after it in quotes becomes the caption:

```md
![The field behind the house](../../assets/blog/my-post/field.jpg "The field in March.")
```

The dithered files are made by themselves (`public/photos/`, not saved in git): when you upload in the app, while `npm run dev` runs, and on every build. By hand: `node tools/photos.mjs`. A cover image is dithered too; link previews keep the original.

### The home page

frith.eu is laid out like a personal homepage: the whole site sits in one framed page, with a menu and your 88×31 button on the left of every page. The home page has boxes: **welcome** (the home page intro, with your profile picture), **latest posts**, **lately** (what you're up to), **what's new** and **neighbours** (the first links from the links page).

- **Lately**: one line each, like `Playing: Forever Kingdom` or `Reading: ...`. Leave it empty to hide the box.

### What's new and links

- **What's new** on the home page lists new and updated posts by itself. Add other changes in **Site → What's new**, one per line: `2026-12-06 Added a links page.` Links like `[links page](/links/)` work.
- **Links page** (`/links/`): a Markdown list, one link per line: `- [Name](https://...) — what it is`. The "link to me" part with your 88×31 button is added below it by itself. Each site's favicon is fetched when the site is built and shown in front of its link (here and in **neighbours**); a site without one gets its first letter in a small tile. The icons are saved on frith.eu, so visitors never load anything from the other sites.
- Every page ends with *last changed* and a date: a post's updated (or published) date, otherwise the date of the last commit that changed it.

## Publish

Commit and push to `main`. GitHub Actions builds the site and publishes it to <https://frith.eu> in about a minute.

## Change the look

The site uses the frith brand (the Hypertext palette: oat paper, near-black ink, link blue, purple for visited links; Instrument Serif/Sans, IBM Plex Mono, light and dark following the system) as it stands after the 2026-12-06 "early web, carried forward" update: 1px bevels instead of flat borders, visited links in purple, the connect line at the top, dithered photos, *last changed* dates, a *What's new* log, a links page, the 88×31 button and a hello comment at the top of the HTML.

- Brand colours, fonts and components: `src/styles/frith/`, a copy of `css/` and `fonts/web/` from the frith brand project (`/home/geraldo/.t3/projects/frith-brand`). Don't edit it here: change the brand there, run its `build.py`, and copy both folders again.
- Blog-specific tweaks: `src/styles/global.css`.
- Logo: `src/components/Logo.astro` (the brand's frith wordmark). Profile picture on the home page: `public/frith-pfp-*-400.png` from the brand's `profile/`. Favicons and the link preview card (`public/og.png`) also come from the brand.
- Header and footer: `src/components/Header.astro`, `src/components/Footer.astro`. The connect line ("connected to frith.eu · 174 KB in 0.1 s"): `src/components/Connect.astro` with `public/js/frith-connect.js` (a copy of the brand's `js/frith-connect.js`; its lights only show real loading).
- Page frame (hello comment, connect line, header, menu, *last changed*, footer): `src/layouts/Page.astro`; the menu and the 88×31 box: `src/components/Menu.astro`; the frame and the grooved boxes: top of `src/styles/global.css`. Post page: `src/layouts/BlogPost.astro`. Home page: `src/pages/index.astro`.
- The 88×31 buttons in `public/` (`frith-88x31-*`) come from the brand's `social/`.

## Files

| Path | What it is |
| --- | --- |
| `src/content/blog/` | Posts (Markdown) |
| `src/content/pages/about.md` | About page |
| `src/content/site.json` | Site title, description, your name, home intro, Lately, What's new |
| `src/content/pages/links.md` | Links page |
| `src/assets/blog/` | Images used in posts |
| `app/` | The frith blog app (server, page, launcher, installer) |
| `tools/photos.mjs` | Dithers photos into `public/photos/` (generated, git-ignored) |
| `tools/astro-photos.mjs` | Runs it for `astro dev`/`build` and frames photos in posts |
| `keystatic.config.ts` | Keystatic editor fields |
| `public/CNAME` | Custom domain (the real setting is in the repo's Settings → Pages) |
