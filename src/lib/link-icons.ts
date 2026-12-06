import fs from 'node:fs';
import path from 'node:path';

// Favicons fetched by tools/link-icons.mjs into public/link-icons/<host>.png.
// A site without one gets the first letter of its name in a small sunken tile.

const DIR = path.resolve('public/link-icons');

export function linkIcon(href: string, name: string): string {
	let host = '';
	try {
		host = new URL(href).hostname;
	} catch {
		return '';
	}
	const letter = (name.trim()[0] ?? '?').toUpperCase();
	if (fs.existsSync(path.join(DIR, `${host}.png`))) {
		return `<img class="link-icon" src="/link-icons/${host}.png" width="16" height="16" alt="" loading="lazy" />`;
	}
	return `<span class="link-icon link-letter" aria-hidden="true">${letter.replace(/[<>&"]/g, '')}</span>`;
}

/** Put an icon in front of every list item that starts with an external link. */
export function withLinkIcons(html: string): string {
	return html.replace(/<li>(\s*(?:<p>)?\s*)<a href="(https?:\/\/[^"]+)"([^>]*)>([^<]*)<\/a>/g, (_, pre, href, attrs, text) => `<li>${pre}<a href="${href}"${attrs}>${linkIcon(href, text)}${text}</a>`);
}
