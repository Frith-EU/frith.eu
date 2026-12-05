// Site-wide settings. Edit them in the editor under "Site settings",
// or directly in src/content/site.json.
import site from './content/site.json';

export const SITE_TITLE = site.title;
export const SITE_DESCRIPTION = site.description ?? '';
export const SITE_AUTHOR = site.author ?? '';
export const SITE_INTRO = site.intro ?? '';
