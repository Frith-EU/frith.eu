// frith blog: a small local app to write and publish posts.
// Start it with app/frith-blog (or the "frith blog" entry in the app menu).
// It edits the same files as the Keystatic editor: src/content/blog/*.md, src/content/site.json,
// src/content/pages/about.md, src/content/pages/links.md and images in src/assets/blog/<slug>/.
// Photos are dithered as they're uploaded (tools/photos.mjs), and the preview shows them that way.
// It listens on 127.0.0.1 only and stops by itself when no window has used it for a while.

import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { micromark } from 'micromark';
import { gfm, gfmHtml } from 'micromark-extension-gfm';
import YAML from 'yaml';
import { ditherPhoto, OUTPUT as PHOTOS, PHOTO, photoHtml } from '../tools/photos.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = path.join(ROOT, 'app');
const POSTS = path.join(ROOT, 'src/content/blog');
const ASSETS = path.join(ROOT, 'src/assets/blog');
const SITE = path.join(ROOT, 'src/content/site.json');
const ABOUT = path.join(ROOT, 'src/content/pages/about.md');
const LINKS = path.join(ROOT, 'src/content/pages/links.md');
const FRITH = path.join(ROOT, 'src/styles/frith');
const CONTENT_PATHS = ['src/content', 'src/assets/blog'];
const IMAGE_PREFIX = '../../assets/blog/';

const portArg = process.argv.indexOf('--port');
const PORT = Number(portArg > -1 ? process.argv[portArg + 1] : process.env.PORT || 4319);
const IDLE_MS = Number(process.env.FRITH_BLOG_IDLE_MS || 10 * 60 * 1000);

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TYPES = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.gif': 'image/gif',
	'.webp': 'image/webp',
	'.avif': 'image/avif',
	'.woff2': 'font/woff2',
};

// ── helpers ────────────────────────────────────────────────────────────────

class HttpError extends Error {
	constructor(status, message) {
		super(message);
		this.status = status;
	}
}

export function slugify(text) {
	return String(text)
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 80)
		.replace(/-+$/, '');
}

function checkSlug(slug) {
	if (typeof slug !== 'string' || !SLUG.test(slug)) {
		throw new HttpError(400, 'The address can only use lowercase letters, numbers and dashes.');
	}
	return slug;
}

function dateString(value) {
	if (!value) return null;
	if (value instanceof Date) return value.toISOString().slice(0, 10);
	const s = String(value).slice(0, 10);
	if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new HttpError(400, `"${value}" isn't a date.`);
	return s;
}

export function parseMarkdown(text) {
	const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
	if (!m) return { data: {}, body: text };
	return { data: YAML.parse(m[1]) ?? {}, body: m[2] };
}

function writeMarkdown(data, body) {
	const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== null && v !== undefined && v !== ''));
	const yaml = YAML.stringify(clean, { lineWidth: 0 }).trimEnd();
	const text = body.replace(/\s+$/, '');
	return `---\n${yaml}\n---\n${text ? text + '\n' : ''}`;
}

function postData(input) {
	const title = String(input.title ?? '').trim();
	if (!title) throw new HttpError(400, 'A post needs a title.');
	const data = {
		title,
		description: String(input.description ?? '').trim(),
		pubDate: dateString(input.pubDate) ?? new Date().toISOString().slice(0, 10),
		updatedDate: dateString(input.updatedDate),
		draft: Boolean(input.draft),
		heroImage: input.heroImage || null,
	};
	if (data.heroImage && !String(data.heroImage).startsWith(IMAGE_PREFIX)) {
		throw new HttpError(400, 'The cover image must be uploaded through the app.');
	}
	return data;
}

async function postFile(slug) {
	for (const ext of ['.md', '.mdx']) {
		const file = path.join(POSTS, slug + ext);
		if (existsSync(file)) return file;
	}
	return null;
}

async function readPost(slug) {
	const file = await postFile(checkSlug(slug));
	if (!file) throw new HttpError(404, 'That post no longer exists.');
	const { data, body } = parseMarkdown(await fs.readFile(file, 'utf8'));
	return {
		slug,
		ext: path.extname(file),
		data: {
			title: data.title ?? slug,
			description: data.description ?? '',
			pubDate: dateString(data.pubDate) ?? '',
			updatedDate: dateString(data.updatedDate) ?? '',
			draft: Boolean(data.draft),
			heroImage: data.heroImage ?? null,
		},
		body,
	};
}

async function listPosts() {
	await fs.mkdir(POSTS, { recursive: true });
	const files = (await fs.readdir(POSTS)).filter((f) => /\.mdx?$/.test(f));
	const posts = [];
	for (const f of files) {
		const slug = f.replace(/\.mdx?$/, '');
		if (!SLUG.test(slug)) continue;
		const { data } = await readPost(slug);
		posts.push({ slug, ...data });
	}
	return posts.sort((a, b) => (b.pubDate || '').localeCompare(a.pubDate || '') || a.title.localeCompare(b.title));
}

async function uniqueSlug(base) {
	let slug = base || 'post';
	for (let i = 2; await postFile(slug); i++) slug = `${base}-${i}`;
	return slug;
}

async function savePost(oldSlug, input) {
	const data = postData(input.data ?? {});
	let body = String(input.body ?? '');
	let slug = checkSlug(input.slug || slugify(data.title) || 'post');
	let ext = '.md';

	if (!oldSlug) {
		slug = await uniqueSlug(slug);
	} else if (slug !== oldSlug) {
		if (await postFile(slug)) throw new HttpError(409, 'Another post already uses that address.');
		const oldFile = await postFile(oldSlug);
		const oldAssets = path.join(ASSETS, oldSlug);
		if (existsSync(oldAssets)) await fs.rename(oldAssets, path.join(ASSETS, slug));
		const from = `${IMAGE_PREFIX}${oldSlug}/`;
		const to = `${IMAGE_PREFIX}${slug}/`;
		body = body.split(from).join(to);
		if (data.heroImage) data.heroImage = data.heroImage.split(from).join(to);
		if (oldFile) {
			ext = path.extname(oldFile);
			await fs.rm(oldFile);
		}
	}
	const file = (await postFile(slug)) ?? path.join(POSTS, slug + ext);
	await fs.writeFile(file, writeMarkdown(data, body));
	return readPost(slug);
}

async function deletePost(slug) {
	const file = await postFile(checkSlug(slug));
	if (file) await fs.rm(file);
	await fs.rm(path.join(ASSETS, slug), { recursive: true, force: true });
}

async function saveImage(slug, name, buffer) {
	checkSlug(slug);
	const rawExt = path.extname(name);
	const ext = rawExt.toLowerCase();
	if (!['.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.svg'].includes(ext)) {
		throw new HttpError(400, 'Use a PNG, JPEG, GIF, WebP, AVIF or SVG image.');
	}
	const base = slugify(path.basename(name, rawExt)) || 'image';
	const dir = path.join(ASSETS, slug);
	await fs.mkdir(dir, { recursive: true });
	let file = base + ext;
	for (let i = 2; existsSync(path.join(dir, file)); i++) file = `${base}-${i}${ext}`;
	await fs.writeFile(path.join(dir, file), buffer);
	// make the dithered light and dark versions now, so the preview can show them
	if (PHOTO.test(file)) await ditherPhoto(path.join(dir, file)).catch((err) => console.error(`couldn't dither ${file}: ${err.message}`));
	return { path: `${IMAGE_PREFIX}${slug}/${file}`, name: file };
}

const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

function render(markdown) {
	let html = micromark(markdown, { extensions: [gfm()], htmlExtensions: [gfmHtml()] });
	// A photo on its own line shows dithered in its frame, as on the site (tools/photos.mjs).
	html = html.replace(/<p><img src="([^"]+)" alt="([^"]*)"(?: title="([^"]*)")? \/><\/p>/g, (all, src, alt, title) => {
		return (src.startsWith(IMAGE_PREFIX) && photoHtml(unescape(src), unescape(alt), unescape(title ?? ''))) || all;
	});
	// Other uploaded images: the site's relative paths point at /assets/blog/ here.
	return html.split(`="${IMAGE_PREFIX}`).join('="/assets/blog/');
}

async function readPage(file, fallbackTitle) {
	if (!existsSync(file)) return { title: fallbackTitle, body: '' };
	const { data, body } = parseMarkdown(await fs.readFile(file, 'utf8'));
	return { title: data.title ?? fallbackTitle, body };
}

async function writePage(file, input, fallbackTitle) {
	const page = input ?? {};
	await fs.mkdir(path.dirname(file), { recursive: true });
	await fs.writeFile(file, writeMarkdown({ title: String(page.title ?? fallbackTitle).trim() || fallbackTitle }, String(page.body ?? '')));
}

async function readSite() {
	const site = JSON.parse(await fs.readFile(SITE, 'utf8'));
	return { site, about: await readPage(ABOUT, 'About'), links: await readPage(LINKS, 'Links') };
}

async function saveSite(input) {
	const s = input.site ?? {};
	const title = String(s.title ?? '').trim();
	if (!title) throw new HttpError(400, 'The site needs a title.');
	const site = {
		title,
		description: String(s.description ?? '').trim(),
		author: String(s.author ?? '').trim(),
		intro: String(s.intro ?? '').trim(),
		// "Lately": lines like "Playing: Forever Kingdom"
		lately: String(s.lately ?? '')
			.split('\n')
			.map((line) => line.trim())
			.filter(Boolean)
			.join('\n'),
		// "What's new": one line per change, "2026-12-06 what changed"
		news: String(s.news ?? '')
			.split('\n')
			.map((line) => line.trim())
			.filter(Boolean)
			.join('\n'),
	};
	await fs.writeFile(SITE, JSON.stringify(site, null, 2) + '\n');
	await writePage(ABOUT, input.about, 'About');
	if (input.links) await writePage(LINKS, input.links, 'Links');
	return readSite();
}

// ── git and publishing ─────────────────────────────────────────────────────

function run(cmd, args, opts = {}) {
	return new Promise((resolve) => {
		execFile(cmd, args, { cwd: ROOT, maxBuffer: 20 * 1024 * 1024, timeout: 5 * 60 * 1000, ...opts }, (err, stdout, stderr) => {
			resolve({ ok: !err, code: err?.code ?? 0, out: `${stdout}${stderr}`.trimEnd() });
		});
	});
}

async function gitIdentity() {
	// Use the git identity if one is set; otherwise sign versions like the repo's last commit.
	const name = await run('git', ['config', 'user.name']);
	const email = await run('git', ['config', 'user.email']);
	if (name.ok && name.out && email.ok && email.out) return [];
	const last = await run('git', ['log', '-1', '--format=%an%n%ae']);
	const [n, e] = last.ok ? last.out.split('\n') : [];
	return ['-c', `user.name=${n || 'frith blog'}`, '-c', `user.email=${e || 'blog@frith.eu'}`];
}

function describeChange(file) {
	if (file === 'src/content/site.json') return 'Site settings';
	if (file === 'src/content/pages/about.md') return 'About page';
	if (file === 'src/content/pages/links.md') return 'Links page';
	const post = /^src\/content\/blog\/(.+)\.mdx?$/.exec(file);
	if (post) return `Post: ${post[1]}`;
	const img = /^src\/assets\/blog\/([^/]+)\/(.+)$/.exec(file);
	if (img) return `Image for ${img[1]}: ${img[2]}`;
	return file;
}

async function changes() {
	const status = await run('git', ['status', '--porcelain=v1', '-uall', '--', ...CONTENT_PATHS]);
	const titles = Object.fromEntries((await listPosts()).map((p) => [p.slug, p.title]));
	const list = [];
	for (const line of status.out.split('\n').filter(Boolean)) {
		const code = line.slice(0, 2);
		let file = line.slice(3);
		if (file.includes(' -> ')) file = file.split(' -> ')[1];
		file = file.replace(/^"|"$/g, '');
		const kind = code.includes('?') || code.includes('A') ? 'new' : code.includes('D') ? 'deleted' : 'changed';
		let label = describeChange(file);
		const slug = /^Post: (.+)$/.exec(label)?.[1];
		if (slug && titles[slug]) label = `Post: ${titles[slug]}`;
		else if (slug && kind === 'deleted') {
			// A deleted post's title comes from the last saved version.
			const old = await run('git', ['show', `HEAD:${file}`]);
			const title = old.ok ? parseMarkdown(old.out).data.title : null;
			if (title) label = `Post: ${title}`;
		}
		list.push({ kind, file, label });
	}
	const remote = (await run('git', ['remote'])).out.split('\n').filter(Boolean);
	const branch = (await run('git', ['branch', '--show-current'])).out || 'main';
	const log = await run('git', ['log', '-8', '--format=%cI%x09%s', '--', ...CONTENT_PATHS]);
	const history = log.ok && log.out ? log.out.split('\n').map((l) => ({ date: l.split('\t')[0], subject: l.split('\t')[1] })) : [];
	return { changes: list, remote: remote.includes('origin') ? 'origin' : remote[0] || null, branch, history };
}

let publishing = false;
async function publish(message) {
	if (publishing) throw new HttpError(409, 'Already publishing.');
	publishing = true;
	try {
		const state = await changes();
		const steps = [];
		const build = await run('npm', ['run', 'build']);
		steps.push({ step: 'Check that the site builds', ok: build.ok, out: build.ok ? '' : build.out.split('\n').slice(-40).join('\n') });
		if (!build.ok) return { ok: false, steps, message: "The site didn't build, so nothing was published. The details are below." };

		if (state.changes.length) {
			await run('git', ['add', '-A', '--', ...CONTENT_PATHS]);
			// Commit exactly the staged content files. Naming CONTENT_PATHS here would fail with
			// "pathspec did not match" while a folder (like an empty src/assets/blog) isn't in git yet.
			const staged = await run('git', ['diff', '--cached', '--name-only', '-z', '--', ...CONTENT_PATHS]);
			const files = staged.out.split('\0').filter(Boolean);
			const subject = String(message || '').trim() || 'Update blog content';
			const commit = files.length
				? await run('git', [...(await gitIdentity()), 'commit', '-m', subject, '--', ...files])
				: { ok: false, out: staged.out || 'Nothing was staged to save.' };
			steps.push({ step: 'Save a version', ok: commit.ok, out: commit.ok ? '' : commit.out });
			if (!commit.ok) return { ok: false, steps, message: "Couldn't save a version. The details are below." };
		}

		if (!state.remote) {
			return {
				ok: true,
				steps,
				message: state.changes.length
					? "Saved a version. The blog isn't connected to GitHub yet, so nothing went online."
					: "Nothing new to publish, and the blog isn't connected to GitHub yet.",
			};
		}
		const push = await run('git', ['push', state.remote, `HEAD:${state.branch}`], { env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
		steps.push({ step: 'Send to GitHub', ok: push.ok, out: push.ok ? '' : push.out });
		if (!push.ok) return { ok: false, steps, message: "Saved a version, but couldn't send it to GitHub. The details are below." };
		return { ok: true, steps, message: 'Published. The site updates in about a minute.' };
	} finally {
		publishing = false;
	}
}

// ── http ───────────────────────────────────────────────────────────────────

async function readBody(req, limit = 25 * 1024 * 1024) {
	const chunks = [];
	let size = 0;
	for await (const chunk of req) {
		size += chunk.length;
		if (size > limit) throw new HttpError(413, 'That file is too big (25 MB at most).');
		chunks.push(chunk);
	}
	return Buffer.concat(chunks);
}

async function json(req) {
	const buf = await readBody(req, 5 * 1024 * 1024);
	try {
		return buf.length ? JSON.parse(buf.toString('utf8')) : {};
	} catch {
		throw new HttpError(400, 'Bad request.');
	}
}

function send(res, status, body, type = 'application/json; charset=utf-8') {
	const data = type.startsWith('application/json') ? JSON.stringify(body) : body;
	res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
	res.end(data);
}

async function sendFile(res, base, rel) {
	const file = path.resolve(base, '.' + path.posix.normalize('/' + rel));
	if (!file.startsWith(base + path.sep)) throw new HttpError(404, 'Not found.');
	try {
		const data = await fs.readFile(file);
		send(res, 200, data, TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream');
	} catch {
		throw new HttpError(404, 'Not found.');
	}
}

let logoSvg = '';
async function indexHtml() {
	if (!logoSvg) {
		const astro = await fs.readFile(path.join(ROOT, 'src/components/Logo.astro'), 'utf8');
		logoSvg = astro.replace(/^---[\s\S]*?---\s*/, '').trim();
	}
	return (await fs.readFile(path.join(APP, 'index.html'), 'utf8')).replace('<!--logo-->', logoSvg);
}

let lastSeen = Date.now();

async function handle(req, res) {
	const host = req.headers.host ?? '';
	if (host !== `127.0.0.1:${PORT}` && host !== `localhost:${PORT}`) throw new HttpError(403, 'Forbidden.');
	if (req.method !== 'GET' && req.headers.origin && !req.headers.origin.endsWith(`//${host}`)) {
		throw new HttpError(403, 'Forbidden.');
	}
	lastSeen = Date.now();
	const url = new URL(req.url, `http://${host}`);
	const p = decodeURIComponent(url.pathname);
	const m = (re) => re.exec(p);
	let r;

	if (req.method === 'GET' && p === '/') return send(res, 200, await indexHtml(), TYPES['.html']);
	if (req.method === 'GET' && (p === '/app.js' || p === '/app.css')) return sendFile(res, APP, p);
	if (req.method === 'GET' && p === '/icon.svg') return sendFile(res, path.join(ROOT, 'public'), 'favicon.svg');
	if (req.method === 'GET' && p.startsWith('/frith/')) return sendFile(res, FRITH, p.slice(7));
	if (req.method === 'GET' && p.startsWith('/assets/blog/')) return sendFile(res, ASSETS, p.slice(13));
	if (req.method === 'GET' && p.startsWith('/photos/')) return sendFile(res, PHOTOS, p.slice(8));

	if (p === '/api/ping') return send(res, 200, { ok: true });
	if (p === '/api/posts' && req.method === 'GET') return send(res, 200, await listPosts());
	if (p === '/api/posts' && req.method === 'POST') return send(res, 201, await savePost(null, await json(req)));
	if ((r = m(/^\/api\/posts\/([^/]+)$/))) {
		if (req.method === 'GET') return send(res, 200, await readPost(r[1]));
		if (req.method === 'PUT') {
			checkSlug(r[1]);
			if (!(await postFile(r[1]))) throw new HttpError(404, 'That post no longer exists.');
			return send(res, 200, await savePost(r[1], await json(req)));
		}
		if (req.method === 'DELETE') return send(res, 200, (await deletePost(r[1]), { ok: true }));
	}
	if (p === '/api/images' && req.method === 'POST') {
		const name = url.searchParams.get('name') || 'image.png';
		return send(res, 201, await saveImage(url.searchParams.get('slug'), name, await readBody(req)));
	}
	if (p === '/api/render' && req.method === 'POST') return send(res, 200, { html: render(String((await json(req)).markdown ?? '')) });
	if (p === '/api/slug' && req.method === 'POST') return send(res, 200, { slug: slugify((await json(req)).title ?? '') });
	if (p === '/api/site' && req.method === 'GET') return send(res, 200, await readSite());
	if (p === '/api/site' && req.method === 'PUT') return send(res, 200, await saveSite(await json(req)));
	if (p === '/api/changes' && req.method === 'GET') return send(res, 200, await changes());
	if (p === '/api/publish' && req.method === 'POST') return send(res, 200, await publish((await json(req)).message));

	throw new HttpError(404, 'Not found.');
}

const server = http.createServer((req, res) => {
	handle(req, res).catch((err) => {
		const status = err.status ?? 500;
		if (status === 500) console.error(err);
		if (!res.headersSent) send(res, status, { error: status === 500 ? `Something went wrong: ${err.message}` : err.message });
	});
});

server.listen(PORT, '127.0.0.1', () => {
	console.log(`frith blog app: http://127.0.0.1:${PORT}/`);
});

// Stop when no window has talked to us for a while (the page pings every 30 seconds).
setInterval(() => {
	if (!publishing && Date.now() - lastSeen > IDLE_MS) {
		console.log('No window open for a while; stopping.');
		process.exit(0);
	}
}, 30 * 1000).unref();
