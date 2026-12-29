/** What the menus offer and say. Pure rules, no page. The page is `menu.ts`. */
import { clockText } from '../life/needs';
import { dayText } from '../hud/rules';

export type Item = 'play' | 'fresh' | 'settings' | 'keys' | 'credits' | 'quit';
/** `sure`: what the button says once you have pressed it, because pressing it again loses something. */
export type Entry = { id: Item; label: string; sure?: string };
export const PAGES = { settings: 'Settings', keys: 'Controls', credits: 'Credits' } as const;
export type Page = keyof typeof PAGES;
export const isPage = (id: Item): id is Page => id in PAGES;

/** The list. `started`: you have been in the world since the page opened, so this is the pause menu. */
export function entries(s: { started: boolean; saved: boolean }): Entry[] {
  const pages = (Object.keys(PAGES) as Page[]).map((id): Entry => ({ id, label: PAGES[id] }));
  if (s.started) return [{ id: 'play', label: 'Resume' }, ...pages.filter((p) => p.id !== 'credits'), { id: 'quit', label: 'Quit to main menu', sure: s.saved ? 'Quit and go back to your last save?' : 'Quit? Nothing is saved yet' }];
  return [{ id: 'play', label: s.saved ? 'Continue' : 'New game' }, ...(s.saved ? [{ id: 'fresh', label: 'New game', sure: 'Erase your save and start over?' } as Entry] : []), ...pages];
}
/** `hours` since the game began. */
export const when = (hours: number) => `${dayText(Math.floor(hours / 24) + 1)}, ${clockText(hours % 24)}`;
/** The line about your save, or nothing where there is nothing to say. */
export function saveLine(s: { started: boolean; hours: number | null; /** Hours in the game now. */ now: number }): string {
  if (s.hours === null) return s.started ? 'Not saved yet. Save at any bedroll or bed.' : '';
  if (!s.started) return `Your save: ${when(s.hours)}`;
  const ago = Math.floor(s.now - s.hours);
  return `Last saved ${when(s.hours)}${ago < 1 ? '' : `, ${ago} ${ago === 1 ? 'hour' : 'hours'} ago`}. Save at any bedroll or bed.`;
}
/** The next button up or down, going round at the ends. */
export const step = (at: number, by: number, of: number) => (at < 0 ? (by > 0 ? 0 : of - 1) : (at + by + of) % of);
