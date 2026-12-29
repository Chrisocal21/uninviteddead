/** What the menus offer and say. Pure rules, no page. The page is `menu.ts`. */
import { clockText } from '../life/needs';
import { dayText } from '../hud/rules';
import { item, ITEMS, type Stack } from '../loot/loot';

export type Item = 'play' | 'fresh' | 'settings' | 'keys' | 'credits' | 'quit';
/** `sure`: what the button says once you have pressed it, because pressing it again loses something. */
export type Entry = { id: Item; label: string; sure?: string };
export const PAGES = { map: 'Map', gear: 'Pack', mate: 'Companion', settings: 'Settings', keys: 'Controls', tools: 'Test', credits: 'Credits', who: 'Who are you?' } as const;
export type Page = keyof typeof PAGES;
/** The tabs of the pause menu, left to right. A new one goes in here, in `PAGES`, and gets an empty section in `index.html`. */
const TABS: readonly Page[] = ['map', 'gear', 'mate', 'settings', 'keys', 'tools'], HOME: readonly Page[] = ['settings', 'keys', 'credits'];
/** `testing`: whoever plays may have the test tools. */
export const tabs = (testing: boolean): Page[] => TABS.filter((t) => t !== 'tools' || testing);
export const isPage = (id: string): id is Page => Object.hasOwn(PAGES, id);

/** The list. `started`: you have been in the world since the page opened, so this is the pause menu. */
export function entries(s: { started: boolean; saved: boolean }): Entry[] {
  const pages = HOME.map((id): Entry => ({ id: id as Item, label: PAGES[id] }));
  if (s.started) return [{ id: 'play', label: 'Resume' }, { id: 'quit', label: 'Quit to main menu', sure: s.saved ? 'Quit and go back to your last save?' : 'Quit? Nothing is saved yet' }];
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

/** How far the big map zooms: 1 is all of it. And the part of it you are looking at: its middle, in the map's own metres. */
export const ZOOMS = [1, 9] as const;
export type Hold = { u: number; v: number; zoom: number };
/** Kept over the land: never past an edge, and in the middle where all of it fits. `fit`: pixels to a metre at a zoom of 1. `least`: how far out it goes. */
export function hold(at: Hold, land: { half: number; top: number; bottom: number }, w: number, h: number, fit: number, least: number = ZOOMS[0]): Hold {
  const zoom = Math.min(ZOOMS[1], Math.max(least, at.zoom)), k = fit * zoom, keep = (v: number, lo: number, hi: number, seen: number) => (hi - lo <= seen ? (lo + hi) / 2 : Math.min(hi - seen / 2, Math.max(lo + seen / 2, v)));
  return { u: keep(at.u, -land.half, land.half, w / k), v: keep(at.v, land.top, land.bottom, h / k), zoom };
}
/** What a thing in your pack is good for, in one line. */
export function about({ id, n }: Stack, key: { eat: string; medicine: string }): string {
  const { heals, feeds, wets, kind } = item(id), good = [heals && `${heals} health`, feeds && `${feeds} food`, wets && `${wets} water`].filter(Boolean).join(', '), name = `${ITEMS[id].name}${n > 1 ? `, ${n} of them` : ''}`;
  if (good) return `${name}. Gives back ${good}. ${heals ? key.medicine : key.eat} uses the best one for you.`;
  const why: Partial<Record<typeof kind, string>> = { ammo: 'Reloading takes these.', seeds: 'Plant them in a garden.', makings: 'For making a bedroll.', gear: 'Lay it out to sleep and save.', part: 'Bolts on to a truck.', melee: 'To hit with.', tool: 'Starts a truck without its key.' };
  return `${name}.${id === 'raw' ? ' Cook it at a campfire.' : why[kind] ? ` ${why[kind]}` : ''}`;
}
