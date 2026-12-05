// @ts-check

import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import keystatic from '@keystatic/astro';
import { defineConfig, fontProviders } from 'astro/config';

// The Keystatic editor only runs on your own computer (npm run dev).
// The published site stays fully static, so it can be hosted for free.
const isDev = process.argv.includes('dev');

// https://astro.build/config
export default defineConfig({
	site: 'https://frith.eu',
	integrations: [mdx(), sitemap(), ...(isDev ? [react(), keystatic()] : [])],
	fonts: [
		{
			provider: fontProviders.local(),
			name: 'Atkinson',
			cssVariable: '--font-atkinson',
			fallbacks: ['sans-serif'],
			options: {
				variants: [
					{
						src: ['./src/assets/fonts/atkinson-regular.woff'],
						weight: 400,
						style: 'normal',
						display: 'swap',
					},
					{
						src: ['./src/assets/fonts/atkinson-bold.woff'],
						weight: 700,
						style: 'normal',
						display: 'swap',
					},
				],
			},
		},
	],
});
