import { getCollection } from 'astro:content';

// Published posts, newest first. Drafts only appear while running `npm run dev`.
export async function getPosts() {
	const posts = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);
	return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}
