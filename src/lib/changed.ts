import { execFileSync } from 'node:child_process';

// "last changed" dates for the f-stamp at the end of a page.

/** The date of the last commit that touched any of these files (paths from the repo root). */
export function gitDate(...files: string[]): Date | null {
	try {
		const out = execFileSync('git', ['log', '-1', '--format=%cI', '--', ...files], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
		return out ? new Date(out) : null;
	} catch {
		return null;
	}
}

/** The latest of some dates, ignoring missing ones. */
export function latest(...dates: (Date | null | undefined)[]): Date | null {
	const valid = dates.filter((d): d is Date => d instanceof Date && !Number.isNaN(d.valueOf()));
	return valid.length ? new Date(Math.max(...valid.map((d) => d.valueOf()))) : null;
}

/** 2026-12-06 */
export function isoDay(date: Date): string {
	return date.toISOString().slice(0, 10);
}
