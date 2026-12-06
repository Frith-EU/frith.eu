// Favicons for the links page and the Neighbours box.
// At build time (and while `astro dev` runs) every site linked from src/content/pages/links.md gets its
// favicon fetched once and saved as a 32px PNG in public/link-icons/<host>.png, so visitors load it
// from frith.eu and never from the other site. A site without a usable icon gets a letter instead
// (see src/lib/link-icons.ts). Icons for sites no longer on the list are removed.
//
// Run by hand: node tools/link-icons.mjs [--force]

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const LINKS = path.join(ROOT, 'src/content/pages/links.md');
export const OUTPUT = path.join(ROOT, 'public/link-icons');
const SIZE = 32;
const TIMEOUT = 6000;
const UA = 'frith.eu link icons (+https://frith.eu/links/)';

/** The external links in a markdown text, as { name, href, host }. */
export function linksIn(markdown) {
	return [...markdown.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)].map((m) => ({ name: m[1], href: m[2], host: new URL(m[2]).hostname }));
}

const get = (url, accept) =>
	fetch(url, { headers: { 'user-agent': UA, accept }, redirect: 'follow', signal: AbortSignal.timeout(TIMEOUT) });

/** Icon URLs to try for a page, best first. */
async function candidates(href) {
	const found = [];
	try {
		const res = await get(href, 'text/html');
		if (res.ok) {
			const html = (await res.text()).slice(0, 200_000);
			for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
				const rel = /\brel\s*=\s*["']?([^"'>]+)/i.exec(tag)?.[1]?.toLowerCase() ?? '';
				const url = /\bhref\s*=\s*["']?([^"'\s>]+)/i.exec(tag)?.[1];
				if (!url || !/\b(icon|apple-touch-icon)\b/.test(rel)) continue;
				const sizes = Number(/\bsizes\s*=\s*["']?(\d+)/i.exec(tag)?.[1] ?? 0);
				const svg = /\.svg(\?|$)/i.test(url) || /image\/svg/i.test(tag);
				// prefer an svg, then the smallest size that is still at least 32px
				const score = svg ? 0 : sizes >= SIZE ? sizes : sizes ? 10_000 - sizes : 5_000;
				found.push({ url: new URL(url, res.url).href, score });
			}
		}
	} catch {
		// the page didn't load: fall back to /favicon.ico
	}
	found.sort((a, b) => a.score - b.score);
	return [...found.map((f) => f.url), new URL('/favicon.ico', href).href];
}

/** Fetch one site's icon into OUTPUT. Returns true when an icon was saved. */
export async function fetchIcon(href, out) {
	for (const url of await candidates(href)) {
		if (url.startsWith('data:')) continue;
		try {
			const res = await get(url, 'image/*');
			if (!res.ok) continue;
			const buf = Buffer.from(await res.arrayBuffer());
			const img = sharp(buf, { density: 300 });
			const { width = 0 } = await img.metadata();
			await img
				.resize(SIZE, SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: width && width < SIZE ? 'nearest' : 'lanczos3' })
				.png()
				.toFile(out);
			return true;
		} catch {
			// not an image sharp can read (an old .ico, html...): try the next one
		}
	}
	return false;
}

/** Fetch the icons that are missing (all of them with force) and prune old ones. */
export async function fetchLinkIcons({ force = false, log = () => {} } = {}) {
	const markdown = await fs.readFile(LINKS, 'utf8').catch(() => '');
	const hosts = new Map(linksIn(markdown).map((l) => [l.host, l.href]));
	await fs.mkdir(OUTPUT, { recursive: true });
	let saved = 0;
	await Promise.all(
		[...hosts].map(async ([host, href]) => {
			const out = path.join(OUTPUT, `${host}.png`);
			const missing = await fs.access(out).then(() => false, () => true);
			if (!force && !missing) return;
			if (await fetchIcon(href, out)) saved++;
			else log(`no icon for ${host}, it gets a letter`);
		}),
	);
	for (const file of await fs.readdir(OUTPUT)) {
		if (!hosts.has(file.replace(/\.png$/, ''))) await fs.rm(path.join(OUTPUT, file));
	}
	return saved;
}

/** Astro integration: fetch missing icons before dev/build, and again when links.md changes in dev. */
export default function frithLinkIcons() {
	return {
		name: 'frith-link-icons',
		hooks: {
			'astro:config:setup': async ({ logger }) => {
				const n = await fetchLinkIcons({ log: (m) => logger.info(m) });
				if (n) logger.info(`saved ${n} link icon${n === 1 ? '' : 's'} into public/link-icons/`);
			},
			'astro:server:setup': ({ server, logger }) => {
				server.watcher.on('change', (file) => {
					if (file === LINKS) fetchLinkIcons({ log: (m) => logger.info(m) }).catch((err) => logger.warn(err.message));
				});
			},
		},
	};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const n = await fetchLinkIcons({ force: process.argv.includes('--force'), log: console.log });
	console.log(`saved ${n} icon${n === 1 ? '' : 's'} in public/link-icons/`);
}
