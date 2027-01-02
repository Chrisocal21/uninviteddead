/** The game wiki: everything is on it, every link goes somewhere, and no real place is named. */
import { describe, expect, it } from 'vitest';
import { FURN_IDS } from '../src/build/furnish';
import { ITEMS, ITEM_IDS } from '../src/loot/loot';
import { TABS, entries, groupsOf, pieces, search, type Tab } from '../src/wiki/entries';
import { OURS } from '../src/world/names';

const all = entries(), ids = new Set(all.map((e) => e.id)), texts = all.flatMap((e) => [e.about, ...e.get, ...e.use, ...e.facts.flat()].map((t) => ({ e, t })));
describe('the game wiki', () => {
  it('has every item and every piece of furniture, each once', () => { for (const i of ITEM_IDS) if (!i.startsWith('whole_')) expect(ids.has(i), i).toBe(true); for (const f of FURN_IDS) expect(ids.has(`f-${f}`), f).toBe(true); expect(ids.size).toBe(all.length); });
  it('has no link that goes nowhere, and no broken text', () => { for (const { e, t } of texts) { for (const p of pieces(t)) if (p.to) expect(ids.has(p.to), `${e.id}: ${p.to}`).toBe(true); expect(t, e.id).not.toMatch(/undefined|NaN|\[object/); } });
  it('says for everything how to get it, or what it is', () => { expect(all.filter((e) => !e.get.length && !e.use.length && !e.about).map((e) => e.id)).toEqual([]); });
  it('names no real place', () => { const real = Object.keys(OURS).filter((n) => n !== 'Concrete'); for (const { e, t } of texts) for (const n of real) expect(t.includes(n), `${e.id}: ${n}`).toBe(false); });
  it('puts all of it into a group somewhere', () => { expect((Object.keys(TABS) as Tab[]).flatMap((t) => groupsOf(all, t).map((g) => all.filter((e) => e.tab === t && e.group === g).length)).reduce((a, b) => a + b, 0)).toBe(all.length); });
  it('drops what was planned as soon as the game has it', () => { const plan = { name: ITEMS.stew?.name ?? 'Camp stew', tab: 'food' as const, group: 'Cooked', about: 'x' }; expect(entries([plan]).some((e) => e.planned)).toBe(false); expect(entries([{ ...plan, name: 'Moon cheese' }]).filter((e) => e.planned).length).toBe(1); });
  it('finds a thing by its name first, and then by what it is for', () => { expect(search(all, 'rope')[0].id).toBe('rope'); expect(search(all, 'deer')[0].id).toBe('a-deer'); expect(search(all, 'pemmican').length).toBeGreaterThan(0); expect(search(all, '  ')).toEqual([]); });
});
