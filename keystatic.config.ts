import { collection, config, fields, singleton } from '@keystatic/core';

// The editor at http://localhost:4321/keystatic (run `npm run dev`).
// Everything it saves is a plain file in this repo.
const images = {
	directory: 'src/assets/blog',
	publicPath: '../../assets/blog/',
};

export default config({
	storage: { kind: 'local' },
	ui: {
		brand: { name: 'frith.eu' },
		navigation: { Writing: ['blog'], Site: ['about', 'site'] },
	},
	collections: {
		blog: collection({
			label: 'Posts',
			slugField: 'title',
			path: 'src/content/blog/*',
			entryLayout: 'content',
			format: { contentField: 'content' },
			columns: ['title', 'pubDate', 'draft'],
			schema: {
				title: fields.slug({ name: { label: 'Title' } }),
				description: fields.text({
					label: 'Summary',
					description: 'One or two lines. Shown in lists, search results and link previews.',
					multiline: true,
				}),
				pubDate: fields.date({
					label: 'Published on',
					defaultValue: { kind: 'today' },
					validation: { isRequired: true },
				}),
				updatedDate: fields.date({ label: 'Updated on' }),
				draft: fields.checkbox({
					label: 'Draft',
					description: 'Drafts show while you run the site locally, but are never published.',
					defaultValue: true,
				}),
				heroImage: fields.image({ label: 'Cover image', ...images }),
				content: fields.markdoc({
					label: 'Post',
					extension: 'md',
					options: { image: images },
				}),
			},
		}),
	},
	singletons: {
		site: singleton({
			label: 'Site settings',
			path: 'src/content/site',
			format: { data: 'json' },
			schema: {
				title: fields.text({ label: 'Site title', validation: { isRequired: true } }),
				description: fields.text({
					label: 'Site description',
					description: 'Used for search engines and the RSS feed.',
				}),
				author: fields.text({ label: 'Your name' }),
				intro: fields.text({
					label: 'Home page intro',
					description: 'A few lines shown above your posts on the home page.',
					multiline: true,
				}),
			},
		}),
		about: singleton({
			label: 'About page',
			path: 'src/content/pages/about',
			format: { contentField: 'content' },
			entryLayout: 'content',
			schema: {
				title: fields.text({ label: 'Title', defaultValue: 'About' }),
				content: fields.markdoc({ label: 'Text', extension: 'md', options: { image: images } }),
			},
		}),
	},
});
