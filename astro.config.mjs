// @ts-check

import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import keystatic from '@keystatic/astro';
import { defineConfig } from 'astro/config';
import frithPhotos from './tools/astro-photos.mjs';
import frithLinkIcons from './tools/link-icons.mjs';

// The Keystatic editor only runs on your own computer (npm run dev).
// The published site stays fully static, so it can be hosted for free.
const isDev = process.argv.includes('dev');

// https://astro.build/config
export default defineConfig({
	site: 'https://frith.eu',
	integrations: [mdx(), sitemap(), frithPhotos(), frithLinkIcons(), ...(isDev ? [react(), keystatic()] : [])],
	// Photos in posts are dithered to the frith palette at build time (tools/photos.mjs).
	// Sites on the links page get their favicon fetched at build time (tools/link-icons.mjs).
	// Code colours come from the frith tokens (see the bottom of src/styles/global.css).
	markdown: { shikiConfig: { theme: 'css-variables' } },
});
