import { describe, expect, it } from 'vitest';
import { at, columnsOf, first, jump, keep, step, type Mate } from '../src/friend/menu';
import { MANNERS } from '../src/friend/companion';
import { STANCES } from '../src/friend/post';
import { TASK_IDS } from '../src/friend/tasks';
import { KINDS } from '../src/friend/trips';
import { ICONS } from '../src/hud/icons';

const mate = (o: Partial<Mate> = {}): Mate => ({ order: 'follow', stance: 'easy', manner: 'protective', task: null, talks: 'some', weapon: 'hatchet', blades: ['hatchet'], out: false, busy: '', here: true, hatchet: true, full: false, patch: false, broken: false, ...o });
const all = (m: Mate, page = false) => columnsOf(m, page).flatMap((c) => c.picks), get = (m: Mate, id: string, page = false) => all(m, page).find((p) => p.id === id);

describe('the small menu for your companion', () => {
  it('has five short columns, and everything you can ask of them is in it', () => {
    const cols = columnsOf(mate({ broken: true })); expect(cols.map((c) => c.id)).toEqual(['stay', 'fight', 'near', 'get', 'hand']); for (const c of cols) expect(c.picks.length, c.id).toBeLessThanOrEqual(7);
    const ids = all(mate({ broken: true, rack: true })).map((p) => p.id); for (const id of [...STANCES.map((s) => `stay ${s}`), 'wait', ...MANNERS.map((s) => `fight ${s}`), ...TASK_IDS.map((t) => `near ${t}`), ...KINDS.map((k) => `get ${k}`), 'get any', 'packs', 'spare', 'page']) expect(ids, id).toContain(id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('takes a word or two each, with a drawing', () => { for (const page of [false, true]) for (const p of [...all(mate({ broken: true, patch: true, blades: ['hatchet', 'hunting'] }), page), ...all(mate({ out: true }), page)]) { expect(p.label.length, p.label).toBeLessThanOrEqual(15); expect(p.label.split(' ').length, p.label).toBeLessThanOrEqual(3); expect(ICONS[p.icon], p.icon).toBeTruthy(); } });
  it('shows which switch is on: one in each column', () => {
    const on = (m: Mate) => all(m, true).filter((p) => p.on).map((p) => p.id);
    expect(on(mate())).toEqual(['stay easy', 'fight protective', 'talk some']); expect(on(mate({ order: 'wait', task: 'wood', manner: 'passive' }))).toEqual(['wait', 'fight passive', 'near wood', 'talk some']); expect(on(mate({ stance: 'back', blades: ['hatchet', 'hunting'], weapon: 'hunting' }))).toEqual(['stay back', 'fight protective', 'talk some', 'blade hunting']);
    expect(get(mate(), 'get any')!.on).toBeUndefined();
  });
  it('says why not, in a few words, and lets you stop what they do', () => {
    expect(get(mate({ busy: 'Stop and let them out first' }), 'near wood')!.no).toBe('Stop and let them out first'); expect(get(mate({ hatchet: false }), 'near logs')!.no).toBeTruthy(); expect(get(mate(), 'near logs')!.no).toBeUndefined();
    expect(get(mate({ full: true }), 'get meals')!.no).toBeTruthy(); expect(get(mate({ full: true, broken: true }), 'near mend')!.no).toBeUndefined(); expect(get(mate({ full: true, task: 'search' }), 'near search')!.no).toBeUndefined(); expect(get(mate({ here: false }), 'spare')!.no).toBeTruthy(); expect(get(mate({ here: false }), 'fight passive')!.no).toBeUndefined();
  });
  it('marks what they would do next, and only that', () => {
    const tips = (m: Mate) => all(m).filter((p) => p.tip).map((p) => p.id);
    expect(tips(mate())).toEqual([]); expect(tips(mate({ next: { do: 'fetch', want: 'medicine' } }))).toEqual(['get medicine']); expect(tips(mate({ next: { do: 'task', task: 'wood' } }))).toEqual(['near wood']); expect(tips(mate({ task: 'wood', next: { do: 'task', task: 'wood' } }))).toEqual([]);
    expect(tips(mate({ next: { do: 'give', what: 'drinks' } }))).toEqual(['help drinks']); expect(tips(mate({ patch: true, next: { do: 'heal' } }))).toEqual(['patch']); expect(tips(mate({ next: { do: 'packs' } }))).toEqual(['packs']);
  });
  it('only calls them back while they are away', () => { const cols = columnsOf(mate({ out: true })); expect(cols.map((c) => c.id)).toEqual(['stay', 'fight']); expect(cols[0].picks.map((p) => p.id)).toEqual(['back', 'page']); });
  it('has what you seldom change only on the page, and no way from the page to itself', () => { expect(columnsOf(mate({ blades: ['hatchet', 'hunting'] }), true).map((c) => c.id)).toEqual(['stay', 'fight', 'near', 'get', 'talk', 'blade', 'hand']); expect(get(mate(), 'page', true)).toBeUndefined(); expect(get(mate(), 'talk some')).toBeUndefined(); });
  it('goes round with the arrows, and to a column with its number', () => {
    const cols = columnsOf(mate({ order: 'wait', manner: 'aggressive' })); let p = first(cols); expect(at(cols, p)!.id).toBe('wait');
    expect(at(cols, step(cols, p, 'Down'))!.id).toBe('stay easy'); expect(at(cols, step(cols, { col: 0, row: 0 }, 'Up'))!.id).toBe('wait'); p = step(cols, p, 'Right'); expect(at(cols, p)!.id).toBe('fight aggressive'); expect(step(cols, { col: 0, row: 0 }, 'Left').col).toBe(4);
    p = jump(cols, { col: 0, row: 0 }, 2); expect(at(cols, p)!.id).toBe('fight aggressive'); expect(at(cols, jump(cols, p, 2))!.id).toBe('fight passive'); expect(jump(cols, p, 9)).toEqual(p);
    expect(at(columnsOf(mate({ next: { do: 'fetch', want: 'ammo' } })), first(columnsOf(mate({ next: { do: 'fetch', want: 'ammo' } }))))!.id).toBe('get ammo');
  });
  it('stays on something when the columns change, and does nothing without any', () => { expect(keep(columnsOf(mate({ out: true })), { col: 4, row: 6 })).toEqual({ col: 1, row: 2 }); expect(step([], { col: 0, row: 0 }, 'Up')).toEqual({ col: 0, row: 0 }); expect(at([], first([]))).toBeUndefined(); });
});
