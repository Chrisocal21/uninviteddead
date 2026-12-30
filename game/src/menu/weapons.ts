/** The weapons tab of the pause menu: what is on each of your weapons, what else would go there, and what that changes. What goes where is worked out in `gun/parts.ts`. */
import type { Recipe } from '../camp/craft';
import { MADE, PARTS, SLOTS, SLOT_NAMES, benchFor, changes, looksOnly, nameOf, onName, options, standing, type ModId, type On, type Rack, type Slot, type Standing } from '../gun/parts';
import { MELEE, isGun, type HeldId } from '../gun/rules';
import { GUN_NAMES } from '../hud/rules';
import type { Thumbs } from '../hud/thumbs';
import { ITEMS, type ItemId, type Pack } from '../loot/loot';
import { again, make, press } from './pages';

export type ArmsNow = { rack: Rack; pack: Pack; /** The weapons you have, and the one in your hands. */ mine: HeldId[]; held: HeldId; /** A workbench or a table is within reach. */ bench: boolean; /** Back to the game, and it is done there. Why not, or ''. */ fit(id: HeldId, slot: Slot, part: ModId | null): string };
const TAGS: Record<Standing, string> = { on: 'On it', have: 'You have it', make: 'You can make it', none: '' }, ORDER: Standing[] = ['on', 'have', 'make', 'none'];
export const weaponName = (id: HeldId) => (isGun(id) ? GUN_NAMES[id] : MELEE[id].name);
/** What goes into one, and how much of it you have. */
const needs = (r: Recipe, pack: Pack): { id: ItemId; name: string; need: number; have: number; tool?: true }[] => [
  ...(Object.entries(r.needs) as [ItemId, number][]).map(([id, need]) => ({ id, name: ITEMS[id].name, need, have: pack.count(id) })),
  ...(r.any ? [{ id: r.any.of.find((i) => pack.count(i)) ?? r.any.of[0], name: r.any.name.replace(/^a /, '').replace(/^./, (c) => c.toUpperCase()), need: 1, have: r.any.of.reduce((n, i) => n + pack.count(i), 0) }] : []),
  ...(r.tool ? [{ id: r.tool, name: ITEMS[r.tool].name, need: 1, have: pack.count(r.tool), tool: true as const }] : []),
];

export function createArmsPage(root: HTMLElement, thumbs: Thumbs, look: () => ArmsNow) {
  let id: HeldId = 'pistol', part: ModId | null = null, said = '';
  const picture = (into: HTMLElement, of: HeldId | ItemId, cls = '') => { const i = make('i', into, '', cls), css = thumbs.css(of); if (css) i.style.background = css; };
  const show = () => again(root, () => {
    const now = look(), { rack, pack, mine } = now; if (!mine.includes(id)) { id = mine[0]; part = null; }
    const on = rack.on[id], all = SLOTS[id].flatMap((slot) => options(id, slot).map((p) => ({ slot, p, is: standing(on, slot, p, pack) })));
    const it = all.find((o) => o.p === part) ?? ORDER.map((is) => all.find((o) => o.is === is)).find(Boolean)!; part = it.p;
    const page = make('div', root, '', 'handbook arms'), left = make('div', page, '', 'known'), right = make('div', page, '', 'one');
    const tile = (into: HTMLElement, of: HeldId | ItemId, name: string, tag: string, cls: string, picked: boolean, act: () => void) => { const b = press(into, '', act); b.className = `tile${cls}${picked ? ' on' : ''}`; b.setAttribute('aria-pressed', String(picked)); picture(b, of); make('span', b, name); if (tag) make('em', b, tag); };
    const head = make('header', left); make('h2', head, 'Your weapons'); make('p', head, 'Every part does something better and something worse');
    const row = make('div', left, '', 'row mine'); for (const w of mine) { const n = Object.keys(rack.on[w]).length; tile(row, w, weaponName(w), n ? `${n} on it` : '', ' ready', w === id, () => { id = w; part = null; said = ''; show(); }); }
    for (const slot of SLOTS[id]) {
      const place = make('section', left), row = (make('h3', place, SLOT_NAMES[slot]), make('div', place, '', 'row'));
      for (const o of all) if (o.slot === slot) tile(row, o.p, o.is === 'on' ? onName(o.p) : nameOf(o.p), TAGS[o.is], o.is === 'none' ? '' : ` ready is-${o.is}`, o === it, () => { part = o.p; said = ''; show(); });
    }
    const worn = it.is === 'on', there = worn ? undefined : on[it.slot], rest: On = { ...on }; if (worn) delete rest[it.slot];
    picture(right, it.p, 'big'); make('h2', right, worn ? onName(it.p) : nameOf(it.p)); make('p', right, PARTS[it.p].about);
    const { better, worse } = changes(id, it.slot, it.p, rest);
    if (there) make('p', right, `Next to what is on it now: ${onName(there).toLowerCase()}`, 'next');
    for (const [title, list, cls] of [['Better', better, 'good'], ['Worse', worse, 'bad']] as const) if (list.length) { make('h3', right, title); const ul = make('ul', right, '', cls); for (const t of list) make('li', ul, t); }
    if (looksOnly(it.p)) make('p', right, 'It only changes how it looks.', 'next');
    const recipe = MADE[it.p];
    if (recipe && (it.is === 'make' || it.is === 'none')) { make('h3', right, 'It takes'); const list = make('ul', right); for (const n of needs(recipe, pack)) { const ok = n.have >= n.need, li = make('li', list, '', ok ? 'ok' : 'short'); picture(li, n.id); make('span', li, n.name); make('b', li, n.tool ? (ok ? 'You have it' : 'You need one') : `${n.have} of ${n.need}`); } }
    const bench = benchFor(on[it.slot], worn ? null : it.p), far = bench && !now.bench;
    if (bench) make('p', right, far ? 'This needs a workbench or a table. Stand at one and come back here.' : 'You are at a table, so you can do this here.', far ? 'next far' : 'next');
    const why = it.is === 'none' ? (recipe ? 'Something is missing' : 'You have to find one') : far ? 'Not at a table' : null, off = it.slot === 'edge' && PARTS[it.p].stays ? 'Back to the old edge' : PARTS[it.p].stays ? 'Clean it off' : 'Take it off';
    const go = press(right, why ?? (worn ? off : it.is === 'make' ? 'Make it and put it on' : 'Put it on'), () => { said = now.fit(id, it.slot, worn ? null : it.p); if (said) show(); }); go.className = 'go'; go.disabled = !!why;
    make('p', right, said, 'said').setAttribute('role', 'status');
  });
  return { show: () => { const { held, mine } = look(); if (mine.includes(held) && held !== id) { id = held; part = null; } said = ''; show(); } };
}
