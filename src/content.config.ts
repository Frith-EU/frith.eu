import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
	// Markdown and MDX files in src/content/blog/ (the editor writes .md files there).
	loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			description: z.string().optional().default(''),
			pubDate: z.coerce.date(),
			updatedDate: z.coerce.date().optional().nullable(),
			draft: z.boolean().optional().default(false),
			heroImage: z.optional(image()).nullable(),
		}),
});

const pages = defineCollection({
	loader: glob({ base: './src/content/pages', pattern: '**/*.md' }),
	schema: z.object({ title: z.string() }),
});

export const collections = { blog, pages };
