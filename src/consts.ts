// Site-wide settings. Edit them in the frith blog app or the editor under "Site settings",
// or directly in src/content/site.json.
import site from './content/site.json';

export const SITE_TITLE = site.title;
export const SITE_DESCRIPTION = site.description ?? '';
export const SITE_AUTHOR = site.author ?? '';
export const SITE_INTRO = site.intro ?? '';
export const SITE_NEWS: string = (site as { news?: string }).news ?? '';
export const SITE_LATELY: string = (site as { lately?: string }).lately ?? '';
