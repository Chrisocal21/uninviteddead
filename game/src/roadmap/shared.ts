/** What the page at /roadmap and the wiki at /wiki both need: the newest list, and how they draw. */
import { ours } from '../world/names';
import data from './roadmap.json';
import { SAYS, coming, newest, type Item, type Roadmap, type State } from './rules';

/** The newest list is on the branch `notes`, so a tick shows up without putting the whole game online again (docs/RULES.md). No answer within two seconds, and the one that came with the page will do. */
const NOTES = 'https://raw.githubusercontent.com/Chrisocal21/uninviteddead/notes/game/src/roadmap/roadmap.json';
const fresh = async (): Promise<unknown> => { try { const r = await fetch(NOTES, { signal: AbortSignal.timeout(2000) }); return r.ok ? await r.json() : null; } catch { return null; } };
const named = (r: Roadmap): Roadmap => JSON.parse(ours(JSON.stringify(r))) as Roadmap; // the list says the real places, and a player reads ours
const own = data as Roadmap;
export const road = named(import.meta.env.PROD || location.search === '?notes' ? newest(own, await fresh()) : own);
export const make = <K extends keyof HTMLElementTagNameMap>(tag: K, into?: Element | null, text = '', cls = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; into?.append(e); return e; };
export const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!;
/** Small marks, drawn as lines: a tick, a cone, a signpost, a dot, a bar. */
export const MARKS: Record<State, string> = { done: 'M3.5 8.5l3 3 6-7', built: 'M3.5 8.5l3 3 6-7', now: 'M8 2.5l4 10.5H4zM5.6 8.8h4.8M2.5 13.5h11', next: 'M8 14V2.5M8 3.5h4l1.5 1.5L12 6.5H8', later: 'M8 8h.01', parked: 'M5.5 3.5v9M10.5 3.5v9' };
/** The same as boxes to tick. */
const BOX = 'M4.5 2.5h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z';
export const BOXES: Record<State, string> = { done: `${BOX}M5.2 8.3l2 2 3.7-4.4`, built: `${BOX}M5.2 8.3l2 2 3.7-4.4`, now: `${BOX}M5.6 8h4.8`, next: BOX, later: BOX, parked: BOX };
const NS = 'http://www.w3.org/2000/svg';
export const draw = (d: string, cls = 'mark'): SVGSVGElement => { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', cls); p.setAttribute('d', d); s.append(p); return s; };
export const fold = () => draw('M3.5 6l4.5 4.5L12.5 6', 'mark fold');
export const list = (into: Element, items: Pick<Item, 'name' | 'state'>[], marks = MARKS) => { const ul = make('ul', into, '', 'list'); for (const i of items) { const li = make('li', ul, '', i.state); li.title = SAYS[i.state]; li.append(draw(marks[i.state])); make('span', li, i.name); } };
/** Something you can open. Of those with the same name only one is open at a time, so nothing gets long. */
export const drawer = (into: Element, name: string) => { const d = make('details', into), sum = make('summary', d); d.name = name; return { d, sum, body: make('div', d, '', 'body') }; };

/** The day it is where the game is made, and the days of the short plan that are not over. */
export const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date());
export const days = coming(road.plan, today);
