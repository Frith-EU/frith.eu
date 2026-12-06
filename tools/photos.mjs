// Dithered photos for frith.eu.
//
// Every photo in a post goes through the frith dither: the patterned dots of a 90s GIF, in the frith
// palette (DESIGN.md "Imagery" in the frith brand). This is a port of `dither()` in the brand's frith.py,
// so photos are made here at build time and posts stay plain Markdown: put a photo in a post as usual
// (Keystatic or the frith blog app store it in src/assets/blog/<post>/) and the site shows the dithered
// version, light and dark, in a sunken f-photo frame.
//
// Output: public/photos/<post>/<name>-light.png and -dark.png, 320px wide, shown at 640px. The folder
// is generated (and git-ignored); `astro dev`, `astro build` and the app fill it in by themselves.
// By hand: `node tools/photos.mjs` (add --force to remake every photo).

import { closeSync, existsSync, openSync, readSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import sharp from 'sharp';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SOURCE = path.join(ROOT, 'src/assets/blog');
export const OUTPUT = path.join(ROOT, 'public/photos');
const TOKENS = path.join(ROOT, 'src/styles/frith/css/generated/frith-tokens.css');

export const WIDTH = 320; // pixels across; shown at exactly 2x with image-rendering: pixelated
export const PHOTO = /\.(jpe?g|png|webp|avif|gif|tiff?)$/i;
// The tones each mode dithers between, as in DITHER in the brand's frith.py.
const TONES = {
	light: ['ink', 'muted', 'accent', 'rule', 'tile', 'paper'],
	dark: ['paper', 'tile', 'rule', 'muted', 'accent', 'ink'],
};
const BAYER = [
	[0, 8, 2, 10],
	[12, 4, 14, 6],
	[3, 11, 1, 9],
	[15, 7, 13, 5],
];

// The colours come from the brand's own tokens (the copy in src/styles/frith/), so a new palette
// arrives with the next copy of the brand.
let palette;
async function readPalette() {
	if (palette) return palette;
	const css = await fs.readFile(TOKENS, 'utf8');
	palette = { light: {}, dark: {} };
	for (const m of css.matchAll(/--frith-([a-z-]+):\s*light-dark\((#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\)/gi)) {
		palette.light[m[1]] = m[2];
		palette.dark[m[1]] = m[3];
	}
	return palette;
}

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
function lstar(r, g, b) {
	const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
	const y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
	return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
}

/** Dither one image file. Returns { png, width, height }. */
export async function dither(file, mode = 'light', width = WIDTH) {
	const pal = await readPalette();
	const tones = TONES[mode]
		.map((t) => {
			const c = pal[mode][t];
			if (!c) throw new Error(`frith token "${t}" is missing from ${TOKENS}`);
			return { rgb: hex(c), l: lstar(...hex(c)) };
		})
		.sort((a, b) => a.l - b.l);
	const ls = tones.map((t) => t.l);

	const { data, info } = await sharp(file)
		.rotate() // respect the camera's orientation
		.flatten({ background: pal[mode].paper })
		.resize({ width, kernel: 'lanczos3' })
		.removeAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true });
	const { width: w, height: h, channels } = info;
	const lum = new Float64Array(w * h);
	for (let i = 0; i < w * h; i++) lum[i] = lstar(data[i * channels], data[i * channels + 1], data[i * channels + 2]);

	// stretch the 1st..99th percentile over the ramp
	const flat = Float64Array.from(lum).sort();
	const n = flat.length;
	const lo = flat[Math.floor(n / 100)];
	const hi = flat[n - Math.ceil(n / 100) - 1];
	const span = hi - lo || 1;

	const px = new Uint8Array(w * h);
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const v = ls[0] + ((lum[y * w + x] - lo) / span) * (ls[ls.length - 1] - ls[0]);
			let i = 0;
			while (i < ls.length - 2 && v > ls[i + 1]) i++;
			const f = Math.min(1, Math.max(0, (v - ls[i]) / (ls[i + 1] - ls[i])));
			px[y * w + x] = i + (f > (BAYER[y % 4][x % 4] + 0.5) / 16 ? 1 : 0);
		}
	}
	return { png: indexedPng(px, w, h, tones.map((t) => t.rgb)), width: w, height: h };
}

// A plain 8-bit palette PNG, written by hand so the colours stay exactly the brand's.
function indexedPng(px, w, h, colours) {
	const chunk = (type, body) => {
		const len = Buffer.alloc(4);
		len.writeUInt32BE(body.length);
		const tb = Buffer.concat([Buffer.from(type, 'ascii'), body]);
		const crc = Buffer.alloc(4);
		crc.writeUInt32BE(zlib.crc32(tb));
		return Buffer.concat([len, tb, crc]);
	};
	const ihdr = Buffer.alloc(13);
	ihdr.writeUInt32BE(w, 0);
	ihdr.writeUInt32BE(h, 4);
	ihdr.set([8, 3, 0, 0, 0], 8); // 8 bits, palette colour, default compression/filter, no interlace
	const rows = Buffer.alloc((w + 1) * h);
	for (let y = 0; y < h; y++) rows.set(px.subarray(y * w, (y + 1) * w), y * (w + 1) + 1);
	return Buffer.concat([
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk('IHDR', ihdr),
		chunk('PLTE', Buffer.from(colours.flat())),
		chunk('IDAT', zlib.deflateSync(rows, { level: 9 })),
		chunk('IEND', Buffer.alloc(0)),
	]);
}

/** Where the dithered versions of a source photo go. `rel` is relative to src/assets/blog. */
export function outputsFor(rel) {
	const base = rel.replace(PHOTO, '').split(path.sep).join('/');
	return {
		light: { file: path.join(OUTPUT, `${base}-light.png`), url: `/photos/${base}-light.png` },
		dark: { file: path.join(OUTPUT, `${base}-dark.png`), url: `/photos/${base}-dark.png` },
	};
}

/** Make (or remake, if the photo changed) the light and dark versions of one photo. */
export async function ditherPhoto(file, { force = false } = {}) {
	const rel = path.relative(SOURCE, file);
	const out = outputsFor(rel);
	const src = await fs.stat(file);
	let made = false;
	for (const mode of ['light', 'dark']) {
		const target = out[mode].file;
		if (!force && existsSync(target) && (await fs.stat(target)).mtimeMs >= src.mtimeMs) continue;
		const { png } = await dither(file, mode);
		await fs.mkdir(path.dirname(target), { recursive: true });
		await fs.writeFile(target, png);
		made = true;
	}
	return made;
}

/** Dither every photo in src/assets/blog that's new or changed, and drop the versions of photos
 *  that are gone. Returns the number made. */
export async function ditherAll({ force = false } = {}) {
	const wanted = new Set();
	let count = 0;
	if (existsSync(SOURCE)) {
		for (const entry of await fs.readdir(SOURCE, { recursive: true, withFileTypes: true })) {
			if (!entry.isFile() || !PHOTO.test(entry.name)) continue;
			const file = path.join(entry.parentPath, entry.name);
			const out = outputsFor(path.relative(SOURCE, file));
			wanted.add(out.light.file).add(out.dark.file);
			if (await ditherPhoto(file, { force })) count++;
		}
	}
	if (existsSync(OUTPUT)) {
		const dirs = [];
		for (const entry of await fs.readdir(OUTPUT, { recursive: true, withFileTypes: true })) {
			const file = path.join(entry.parentPath, entry.name);
			if (entry.isDirectory()) dirs.push(file);
			else if (!wanted.has(file)) await fs.rm(file);
		}
		// then the folders of posts that have no photos left, deepest first
		for (const dir of dirs.sort((x, y) => y.length - x.length)) {
			if ((await fs.readdir(dir)).length === 0) await fs.rmdir(dir);
		}
	}
	return count;
}

/** Width and height of a PNG, read from its header. */
export function pngSize(buffer) {
	return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

/** The <picture> for a photo, light and dark. `src` is the path as written in the post. */
export function photoHtml(src, alt = '', caption = '') {
	const m = /(?:^|\/)assets\/blog\/(.+)$/.exec(decodeURI(src));
	if (!m || !PHOTO.test(m[1])) return null;
	const out = outputsFor(m[1].split('/').join(path.sep));
	let size = '';
	try {
		const head = Buffer.alloc(24);
		const fd = openSync(out.light.file, 'r');
		readSync(fd, head, 0, 24, 0);
		closeSync(fd);
		const { width, height } = pngSize(head);
		size = ` width="${width * 2}" height="${height * 2}"`;
	} catch {
		// not made yet: the browser works out the size
	}
	const img =
		`<picture><source srcset="${out.dark.url}" media="(prefers-color-scheme: dark)">` +
		`<img src="${out.light.url}" alt="${escape(alt)}"${size} loading="lazy" decoding="async"></picture>`;
	return caption
		? `<figure class="f-photo">${img}<figcaption>${escape(caption)}</figcaption></figure>`
		: `<figure class="f-photo">${img}</figure>`;
}

function escape(s) {
	return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// node tools/photos.mjs [--force]
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const n = await ditherAll({ force: process.argv.includes('--force') });
	console.log(n ? `Dithered ${n} photo${n === 1 ? '' : 's'} into public/photos/.` : 'Every photo is up to date.');
}
