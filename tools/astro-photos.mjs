// Astro integration for dithered photos (see tools/photos.mjs).
// - Before `astro dev` and `astro build`, every new or changed photo in src/assets/blog is dithered.
// - While `astro dev` runs, a photo added there (by Keystatic or the app) is dithered right away.
// - In posts, a photo on its own line becomes a sunken f-photo frame with the light and dark
//   versions; its title ("![alt](photo.jpg "caption")") becomes the caption.

import path from 'node:path';
import { ditherAll, ditherPhoto, PHOTO, photoHtml, SOURCE } from './photos.mjs';

// Images handled as a whole paragraph, so the image visitor leaves them alone.
const handled = new Set();
const key = (node) => `${node.position?.start?.offset}:${node.url}`;

export const photoPlugin = {
	name: 'frith-photos',
	paragraph(node, ctx) {
		const kids = (node.children ?? []).filter((c) => !(c.type === 'text' && !c.value.trim()));
		if (kids.length !== 1 || kids[0].type !== 'image') return;
		const html = photoHtml(kids[0].url, kids[0].alt ?? '', kids[0].title ?? '');
		if (!html) return;
		handled.add(key(kids[0]));
		ctx.replaceNode(node, { type: 'html', value: html });
	},
	image(node, ctx) {
		if (handled.delete(key(node))) return;
		// a photo in the middle of a sentence: no frame, just the dithered picture
		const html = photoHtml(node.url, node.alt ?? '');
		if (html) ctx.replaceNode(node, { type: 'html', value: html.replace(/^<figure class="f-photo">|<\/figure>$/g, '') });
	},
};

export default function frithPhotos() {
	return {
		name: 'frith-photos',
		hooks: {
			'astro:config:setup': async ({ config, logger }) => {
				const n = await ditherAll();
				if (n) logger.info(`dithered ${n} photo${n === 1 ? '' : 's'} into public/photos/`);
				const processor = config.markdown.processor;
				if (processor?.name !== 'satteri') throw new Error('frith-photos needs the default (Sätteri) Markdown processor.');
				processor.options.mdastPlugins.push(photoPlugin);
			},
			'astro:server:setup': ({ server, logger }) => {
				const onFile = async (file) => {
					if (!file.startsWith(SOURCE + path.sep) || !PHOTO.test(file)) return;
					try {
						if (await ditherPhoto(file)) logger.info(`dithered ${path.relative(SOURCE, file)}`);
					} catch (err) {
						logger.warn(`couldn't dither ${path.relative(SOURCE, file)}: ${err.message}`);
					}
				};
				server.watcher.add(SOURCE);
				server.watcher.on('add', onFile);
				server.watcher.on('change', onFile);
			},
		},
	};
}
