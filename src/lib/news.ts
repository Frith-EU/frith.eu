import type { CollectionEntry } from 'astro:content';
import { SITE_NEWS } from '../consts';

// The "what's new" log on the home page: new and updated posts by themselves, plus the lines from
// the "What's new" field in the site settings (one per line: a date, then what changed).

export interface NewsItem {
	date: Date;
	html: string;
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Plain text with [links](https://...) allowed.
function inline(text: string): string {
	return escape(text).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => `<a href="${href}">${label}</a>`);
}

export function getNews(posts: CollectionEntry<'blog'>[], limit = 8): NewsItem[] {
	const items: NewsItem[] = [];
	for (const line of SITE_NEWS.split('\n')) {
		const m = /^\s*(\d{4}-\d{2}-\d{2})\s+(.+?)\s*$/.exec(line);
		if (m) items.push({ date: new Date(`${m[1]}T00:00:00Z`), html: inline(m[2]) });
	}
	for (const post of posts) {
		const link = `<a href="/blog/${post.id}/">${escape(post.data.title)}</a>`;
		items.push({ date: post.data.pubDate, html: `New post: ${link}` });
		if (post.data.updatedDate) items.push({ date: post.data.updatedDate, html: `Updated: ${link}` });
	}
	return items.sort((a, b) => b.date.valueOf() - a.date.valueOf()).slice(0, limit);
}
