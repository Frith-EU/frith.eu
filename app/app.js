// frith blog app: client. Views: #/posts, #/new, #/edit/<slug>, #/site, #/publish.

const view = document.getElementById('view');
const toastEl = document.getElementById('toast');
const IMAGE_PREFIX = '../../assets/blog/';

// ── helpers ────────────────────────────────────────────────────────────────

const esc = (s) =>
	String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function api(path, opts = {}) {
	const init = { ...opts, headers: { ...(opts.headers ?? {}) } };
	if (opts.json !== undefined) {
		init.body = JSON.stringify(opts.json);
		init.headers['Content-Type'] = 'application/json';
	}
	let res;
	try {
		res = await fetch(path, init);
	} catch {
		throw new Error("The app isn't running. Open frith blog from the app menu again.");
	}
	const data = await res.json().catch(() => ({}));
	if (!res.ok) throw new Error(data.error || `Something went wrong (${res.status}).`);
	return data;
}

let toastTimer;
function toast(message, error = false) {
	toastEl.textContent = message;
	toastEl.classList.toggle('error', error);
	toastEl.hidden = false;
	clearTimeout(toastTimer);
	toastTimer = setTimeout(() => (toastEl.hidden = true), error ? 7000 : 3000);
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
function fmtDate(s) {
	const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s ?? '');
	return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : '';
}
const today = () => {
	const d = new Date();
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const clock = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const imageUrl = (p) => (p ? p.replace(IMAGE_PREFIX, '/assets/blog/') : '');
const slugify = (t) =>
	String(t)
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 80)
		.replace(/-+$/, '');

function pickFiles(multiple = false) {
	return new Promise((resolve) => {
		const input = document.createElement('input');
		input.type = 'file';
		input.accept = 'image/png,image/jpeg,image/gif,image/webp,image/avif,image/svg+xml';
		input.multiple = multiple;
		input.addEventListener('change', () => resolve([...input.files]));
		input.click();
	});
}

async function upload(slug, file) {
	return api(`/api/images?slug=${encodeURIComponent(slug)}&name=${encodeURIComponent(file.name)}`, {
		method: 'POST',
		body: file,
	});
}

// ── unsaved changes and routing ────────────────────────────────────────────

let dirty = false;
let saveCurrent = null; // Ctrl+S handler of the current view
let currentHash = location.hash;

function setDirty(value, statusEl) {
	dirty = value;
	if (statusEl) statusEl.textContent = value ? 'unsaved changes' : statusEl.textContent;
}

window.addEventListener('beforeunload', (e) => {
	if (dirty) e.preventDefault();
});

window.addEventListener('hashchange', () => {
	if (dirty && !confirm('You have unsaved changes. Leave without saving?')) {
		history.replaceState(null, '', currentHash);
		return;
	}
	route();
});

document.addEventListener('keydown', (e) => {
	if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
		e.preventDefault();
		saveCurrent?.();
	}
});

function setNav(name) {
	for (const a of document.querySelectorAll('[data-nav]')) {
		if (a.dataset.nav === name) a.setAttribute('aria-current', 'page');
		else a.removeAttribute('aria-current');
	}
}

async function route() {
	dirty = false;
	saveCurrent = null;
	currentHash = location.hash || '#/posts';
	const [, name, arg] = currentHash.split('/');
	try {
		if (name === 'new') await editor(null);
		else if (name === 'edit' && arg) await editor(decodeURIComponent(arg));
		else if (name === 'site') await site();
		else if (name === 'publish') await publish();
		else await posts();
	} catch (err) {
		view.innerHTML = `<div class="f-note f-note--error narrow"><p>${esc(err.message)}</p></div>
			<p><a href="#/posts">Back to posts</a></p>`;
	}
	window.scrollTo(0, 0);
}

// ── posts ──────────────────────────────────────────────────────────────────

async function posts() {
	setNav('posts');
	document.title = 'Posts · frith blog';
	const list = await api('/api/posts');
	const drafts = list.filter((p) => p.draft).length;
	const published = list.length - drafts;
	view.innerHTML = `
		<div class="bar">
			<h1>Posts</h1>
			<a class="f-btn f-btn--accent" href="#/new">New post</a>
		</div>
		${
			list.length
				? `<p class="f-label">${published} published · ${drafts} ${drafts === 1 ? 'draft' : 'drafts'}</p>
				<ul class="f-posts narrow">${list
					.map(
						(p) => `<li class="f-post">
							<time datetime="${esc(p.pubDate)}">${esc(fmtDate(p.pubDate))}</time>
							<div><a href="#/edit/${esc(p.slug)}">${esc(p.title)}</a>${p.draft ? '<span class="f-tag">draft</span>' : ''}</div>
							${p.description ? `<p>${esc(p.description)}</p>` : ''}
						</li>`,
					)
					.join('')}</ul>`
				: `<div class="f-card empty"><p>No posts yet. Start one with <strong>New post</strong>.</p></div>`
		}`;
}

// ── editor ─────────────────────────────────────────────────────────────────

async function editor(slug) {
	setNav('posts');
	const post = slug
		? await api(`/api/posts/${encodeURIComponent(slug)}`)
		: { slug: '', data: { title: '', description: '', pubDate: today(), updatedDate: '', draft: true, heroImage: null }, body: '' };
	let savedSlug = slug;
	let slugTouched = Boolean(slug);
	let heroImage = post.data.heroImage;
	document.title = `${post.data.title || 'New post'} · frith blog`;

	view.innerHTML = `
		<form class="editor" novalidate>
			<div>
				<input class="title-input" name="title" placeholder="Title" aria-label="Title" value="${esc(post.data.title)}" autocomplete="off" />
				<div class="tabs">
					<div class="f-nav" role="tablist" aria-label="Post text">
						<button type="button" role="tab" aria-selected="true" data-tab="write">Write</button>
						<button type="button" role="tab" aria-selected="false" data-tab="preview">Preview</button>
					</div>
					<button type="button" class="f-btn f-btn--quiet f-btn--small" data-action="image">Add image</button>
				</div>
				<textarea class="body-input" name="body" aria-label="Post text" placeholder="Write in Markdown. # for a heading, **bold**, *italic*, [link](https://…), - for a list." spellcheck="true">${esc(post.body)}</textarea>
				<div class="preview f-prose" hidden></div>
			</div>
			<aside class="side" aria-label="Post settings">
				<div class="f-row">
					<button type="submit" class="f-btn f-btn--accent">Save</button>
					<span class="f-label status">${slug ? '' : 'not saved yet'}</span>
				</div>
				<div>
					<label class="f-check"><input type="checkbox" name="draft" ${post.data.draft ? 'checked' : ''} /> Draft</label>
					<p class="f-small f-muted" style="margin:var(--frith-space-1) 0 0">Drafts are never published. Untick when it's ready.</p>
				</div>
				<div class="f-field">
					<label for="f-slug">Address</label>
					<div class="slug"><span>/blog/</span><input id="f-slug" name="slug" value="${esc(post.slug)}" autocomplete="off" spellcheck="false" /></div>
				</div>
				<div class="f-field">
					<label for="f-desc">Summary</label>
					<textarea id="f-desc" name="description" rows="3">${esc(post.data.description)}</textarea>
					<span class="f-hint">One or two lines for lists and link previews.</span>
				</div>
				<div class="f-field">
					<label for="f-pub">Published on</label>
					<input id="f-pub" type="date" name="pubDate" value="${esc(post.data.pubDate)}" required />
				</div>
				<div class="f-field">
					<label for="f-upd">Updated on</label>
					<input id="f-upd" type="date" name="updatedDate" value="${esc(post.data.updatedDate)}" />
				</div>
				<div class="f-field cover">
					<label>Cover image</label>
					<img alt="" hidden />
					<div class="f-row">
						<button type="button" class="f-btn f-btn--quiet f-btn--small" data-action="cover">Choose</button>
						<button type="button" class="f-btn f-btn--quiet f-btn--small" data-action="uncover">Remove</button>
					</div>
				</div>
				<hr />
				<div class="f-row">
					<a class="f-btn f-btn--quiet" href="#/posts">All posts</a>
					<button type="button" class="f-btn f-btn--quiet danger" data-action="delete" ${slug ? '' : 'hidden'}>Delete</button>
				</div>
			</aside>
		</form>`;

	const form = view.querySelector('form');
	const f = form.elements;
	const status = view.querySelector('.status');
	const body = f.body;
	const preview = view.querySelector('.preview');
	const coverImg = view.querySelector('.cover img');
	const uncover = view.querySelector('[data-action="uncover"]');

	const showCover = () => {
		coverImg.hidden = !heroImage;
		coverImg.src = imageUrl(heroImage);
		uncover.hidden = !heroImage;
	};
	showCover();
	if (!slug) f.title.focus();

	const changed = () => setDirty(true, status);
	form.addEventListener('input', (e) => {
		if (e.target === f.slug) slugTouched = true;
		if (e.target === f.title && !slugTouched) f.slug.value = slugify(f.title.value);
		changed();
	});

	const collect = () => ({
		slug: f.slug.value.trim() || slugify(f.title.value),
		data: {
			title: f.title.value,
			description: f.description.value,
			pubDate: f.pubDate.value,
			updatedDate: f.updatedDate.value,
			draft: f.draft.checked,
			heroImage,
		},
		body: body.value,
	});

	let saving = false;
	async function save() {
		if (saving) return false;
		if (!f.title.value.trim()) {
			toast('Give the post a title first.', true);
			f.title.focus();
			return false;
		}
		saving = true;
		status.textContent = 'saving…';
		try {
			const saved = savedSlug
				? await api(`/api/posts/${encodeURIComponent(savedSlug)}`, { method: 'PUT', json: collect() })
				: await api('/api/posts', { method: 'POST', json: collect() });
			savedSlug = saved.slug;
			slugTouched = true;
			f.slug.value = saved.slug;
			heroImage = saved.data.heroImage;
			showCover();
			currentHash = `#/edit/${saved.slug}`;
			history.replaceState(null, '', currentHash);
			view.querySelector('[data-action="delete"]').hidden = false;
			document.title = `${saved.data.title} · frith blog`;
			dirty = false;
			status.textContent = `saved ${clock()}`;
			return true;
		} catch (err) {
			status.textContent = 'not saved';
			toast(err.message, true);
			return false;
		} finally {
			saving = false;
		}
	}
	saveCurrent = save;
	form.addEventListener('submit', (e) => {
		e.preventDefault();
		save();
	});

	// Images need the post's folder, so a new post is saved first.
	async function ensureSaved() {
		if (savedSlug) return true;
		return save();
	}

	view.querySelector('.tabs .f-nav').addEventListener('click', async (e) => {
		const tab = e.target.closest('[data-tab]')?.dataset.tab;
		if (!tab) return;
		for (const b of view.querySelectorAll('[data-tab]')) b.setAttribute('aria-selected', String(b.dataset.tab === tab));
		const showPreview = tab === 'preview';
		body.hidden = showPreview;
		preview.hidden = !showPreview;
		if (showPreview) {
			const { html } = await api('/api/render', { method: 'POST', json: { markdown: body.value } });
			preview.innerHTML = html || '<p class="f-muted">Nothing written yet.</p>';
		}
	});

	view.addEventListener('click', async (e) => {
		const action = e.target.closest('[data-action]')?.dataset.action;
		if (!action) return;
		try {
			if (action === 'image') {
				if (!(await ensureSaved())) return;
				const files = await pickFiles(true);
				for (const file of files) {
					const img = await upload(savedSlug, file);
					const alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
					const md = `![${alt}](${img.path})`;
					const { selectionStart: s, selectionEnd: end, value } = body;
					const before = value.slice(0, s);
					const pad = before && !before.endsWith('\n\n') ? (before.endsWith('\n') ? '\n' : '\n\n') : '';
					body.value = `${before}${pad}${md}\n\n${value.slice(end)}`;
					body.selectionStart = body.selectionEnd = before.length + pad.length + md.length + 2;
				}
				if (files.length) {
					changed();
					body.focus();
				}
			} else if (action === 'cover') {
				if (!(await ensureSaved())) return;
				const [file] = await pickFiles();
				if (!file) return;
				heroImage = (await upload(savedSlug, file)).path;
				showCover();
				changed();
			} else if (action === 'uncover') {
				heroImage = null;
				showCover();
				changed();
			} else if (action === 'delete') {
				if (!confirm(`Delete "${f.title.value || 'this post'}" and its images?`)) return;
				await api(`/api/posts/${encodeURIComponent(savedSlug)}`, { method: 'DELETE' });
				dirty = false;
				toast('Post deleted.');
				location.hash = '#/posts';
			}
		} catch (err) {
			toast(err.message, true);
		}
	});
}

// ── site settings and about page ───────────────────────────────────────────

async function site() {
	setNav('site');
	document.title = 'Site · frith blog';
	const { site, about, links } = await api('/api/site');
	view.innerHTML = `
		<form class="site-form narrow f-stack" novalidate>
			<h1>Site</h1>
			<div class="f-field">
				<label for="s-title">Site title</label>
				<input id="s-title" name="title" value="${esc(site.title)}" />
			</div>
			<div class="f-field">
				<label for="s-desc">Description</label>
				<input id="s-desc" name="description" value="${esc(site.description)}" />
				<span class="f-hint">For search engines and the RSS feed.</span>
			</div>
			<div class="f-field">
				<label for="s-author">Your name</label>
				<input id="s-author" name="author" value="${esc(site.author)}" />
			</div>
			<div class="f-field">
				<label for="s-intro">Home page intro</label>
				<textarea id="s-intro" name="intro" rows="3">${esc(site.intro)}</textarea>
				<span class="f-hint">A few lines above your posts on the home page.</span>
			</div>
			<div class="f-field">
				<label for="s-lately">Lately</label>
				<textarea id="s-lately" name="lately" rows="3">${esc(site.lately ?? '')}</textarea>
				<span class="f-hint">A small box on the home page. One line each, like <code>Playing: Forever Kingdom</code>. Leave empty to hide it.</span>
			</div>
			<div class="f-field">
				<label for="s-news">What's new</label>
				<textarea id="s-news" name="news" class="mono" rows="5">${esc(site.news ?? '')}</textarea>
				<span class="f-hint">The log on the home page. One change per line: the date, then what changed, like <code>2026-12-06 Added a links page.</code> New and updated posts are added by themselves.</span>
			</div>
			<h2>About page</h2>
			<div class="f-field">
				<label for="a-title">Title</label>
				<input id="a-title" name="aboutTitle" value="${esc(about.title)}" />
			</div>
			<div class="f-field">
				<label for="a-body">Text</label>
				<textarea id="a-body" name="aboutBody" class="mono">${esc(about.body)}</textarea>
				<span class="f-hint">Markdown, like a post.</span>
			</div>
			<h2>Links page</h2>
			<div class="f-field">
				<label for="l-title">Title</label>
				<input id="l-title" name="linksTitle" value="${esc(links.title)}" />
			</div>
			<div class="f-field">
				<label for="l-body">Text</label>
				<textarea id="l-body" name="linksBody" class="mono">${esc(links.body)}</textarea>
				<span class="f-hint">One link per line: <code>- [Name](https://...) — what it is</code>. Your 88×31 button is added below it by itself.</span>
			</div>
			<div class="f-row">
				<button type="submit" class="f-btn f-btn--accent">Save</button>
				<span class="f-label status"></span>
			</div>
		</form>`;
	const form = view.querySelector('form');
	const f = form.elements;
	const status = view.querySelector('.status');
	form.addEventListener('input', () => setDirty(true, status));
	async function save() {
		status.textContent = 'saving…';
		try {
			await api('/api/site', {
				method: 'PUT',
				json: {
					site: { title: f.title.value, description: f.description.value, author: f.author.value, intro: f.intro.value, lately: f.lately.value, news: f.news.value },
					about: { title: f.aboutTitle.value, body: f.aboutBody.value },
					links: { title: f.linksTitle.value, body: f.linksBody.value },
				},
			});
			dirty = false;
			status.textContent = `saved ${clock()}`;
		} catch (err) {
			status.textContent = 'not saved';
			toast(err.message, true);
		}
	}
	saveCurrent = save;
	form.addEventListener('submit', (e) => {
		e.preventDefault();
		save();
	});
}

// ── publish ────────────────────────────────────────────────────────────────

const KIND = { new: 'new', changed: 'changed', deleted: 'deleted' };

async function publish(result = null) {
	setNav('publish');
	document.title = 'Publish · frith blog';
	const state = await api('/api/changes');
	const n = state.changes.length;
	view.innerHTML = `
		<div class="narrow">
			<h1>Publish</h1>
			${
				state.remote
					? '<p>Publishing saves a version of your posts and sends it to GitHub. The site updates about a minute later.</p>'
					: `<div class="f-note f-note--warn"><p>This blog isn't connected to GitHub yet. Publishing saves a version on this computer; it goes online once the blog is on GitHub.</p></div>`
			}
			<div class="result"></div>
			<h2 class="f-h3" style="margin-top:var(--frith-space-6)">${n ? `Not published yet (${n})` : 'Not published yet'}</h2>
			${
				n
					? `<ul class="changes">${state.changes
							.map((c) => `<li><span class="f-tag ${c.kind === 'new' ? 'f-tag--accent' : ''}">${KIND[c.kind]}</span><span>${esc(c.label)}</span></li>`)
							.join('')}</ul>`
					: '<p class="f-muted">Everything is published.</p>'
			}
			<form class="f-stack" novalidate>
				<div class="f-field">
					<label for="p-msg">Note for this version <span class="f-muted">(optional)</span></label>
					<input id="p-msg" name="message" placeholder="Update blog content" autocomplete="off" />
				</div>
				<p class="f-small f-muted">Drafts are saved too, but stay hidden on the site.</p>
				<div class="f-row">
					<button type="submit" class="f-btn f-btn--accent">Publish</button>
					<span class="f-label status"></span>
				</div>
			</form>
			${
				state.history.length
					? `<h2 class="f-h3" style="margin-top:var(--frith-space-7)">Earlier versions</h2>
					<ul class="changes history">${state.history
						.map((h) => `<li><time datetime="${esc(h.date)}">${esc(fmtDate(h.date))}</time><span>${esc(h.subject)}</span></li>`)
						.join('')}</ul>`
					: ''
			}
		</div>`;

	const resultEl = view.querySelector('.result');
	if (result) showResult(resultEl, result);
	const form = view.querySelector('form');
	const button = form.querySelector('button');
	const status = form.querySelector('.status');
	form.addEventListener('submit', async (e) => {
		e.preventDefault();
		button.disabled = true;
		status.textContent = 'checking and publishing…';
		try {
			const res = await api('/api/publish', { method: 'POST', json: { message: form.elements.message.value } });
			await publish(res);
		} catch (err) {
			button.disabled = false;
			status.textContent = '';
			toast(err.message, true);
		}
	});
}

function showResult(el, res) {
	const failed = res.steps.find((s) => !s.ok);
	el.innerHTML = `<div class="f-note ${res.ok ? 'f-note--ok' : 'f-note--error'}">
		<p><strong>${esc(res.message)}</strong></p>
		${failed?.out ? `<pre>${esc(failed.out)}</pre>` : ''}
	</div>`;
}

// ── start ──────────────────────────────────────────────────────────────────

// Keep the app's server running while this window is open.
setInterval(() => fetch('/api/ping').catch(() => {}), 30 * 1000);
route();
