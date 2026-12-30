import { describe, expect, it } from 'vitest';
import { CARRIES, LONG, PART_IDS, connect, cut, flip, flow, free, gives, gridOf, hang, lasts, pass, placed, remove, sunOn, trouble, type Grid, type PartId, type Sky } from '../src/life/grid';

const NOON: Sky = { hour: 12, gloom: 0.2 }, NIGHT: Sky = { hour: 0, gloom: 0.2 }, still = (s: Sky) => () => s;
/** Pieces by name, and cables as "a>b", each to the next free place. */
function build(pieces: Record<string, PartId>, ...cables: string[]) {
  const names = Object.keys(pieces), g: Grid = { pieces: names.map((n, i) => placed(i + 1, pieces[n])), cables: [] }, at = (n: string) => g.pieces[names.indexOf(n)];
  for (const c of cables) { const [a, b] = c.split('>'), [name, line] = a.split('.'); expect(connect(g, { from: at(name).id, out: line ? Number(line) : free(g, at(name), 'out')!, to: at(b).id, into: free(g, at(b), 'into')! }), c).toBe(''); }
  return { g, at, got: (n: string, s: Sky = NOON) => flow(g, s).got.get(at(n).id) };
}

describe('the sun on a panel', () => {
  it('is nothing at night, most at noon, and much less under a heavy sky', () => {
    expect(sunOn(NIGHT)).toBe(0); expect(sunOn(NOON)).toBeGreaterThan(0.95); expect(sunOn({ hour: 7, gloom: 0.2 })).toBeLessThan(sunOn({ hour: 10, gloom: 0.2 })); expect(sunOn({ hour: 12, gloom: 1 })).toBeLessThan(0.4); expect(sunOn({ hour: 12, gloom: 1 })).toBeGreaterThan(0.2);
  });
  it('brings what the plan says: one is light for the evening, three are a cold fridge as well', () => {
    let day = 0; for (let h = 0; h < 24; h += 0.25) day += gives(placed(1, 'panel'), { hour: h, gloom: 0.6 }) * 0.25; expect(day).toBeGreaterThan(9); expect(day).toBeLessThan(16);
  });
});

describe('cables', () => {
  it('go from an out to an in, one to a place, and never round in a circle', () => {
    const { g, at } = build({ gen: 'generator', m: 'merger', s: 'splitter', lamp: 'lamp', tap: 'tap' }, 'gen>m', 'm>s', 's>lamp');
    expect(connect(g, { from: at('gen').id, out: 0, to: at('m').id, into: 1 })).toMatch(/already/); expect(connect(g, { from: at('lamp').id, out: 0, to: at('m').id, into: 1 })).toMatch(/Nothing comes out/); expect(connect(g, { from: at('s').id, out: 1, to: at('gen').id, into: 0 })).toMatch(/Nothing goes into/);
    expect(connect(g, { from: at('s').id, out: 1, to: at('m').id, into: 1 })).toMatch(/circle/); expect(connect(g, { from: at('s').id, out: 1, to: at('tap').id, into: 0 })).toMatch(/water|power/); expect(g.cables.length).toBe(3);
  });
  it('reach only so far, and come off again', () => {
    const g: Grid = { pieces: [placed(1, 'generator'), placed(2, 'lamp', { x: LONG + 1, y: 0, z: 0 }), placed(3, 'lamp', { x: LONG - 1, y: 0, z: 0 })], cables: [] }, c = { from: 1, out: 0, to: 3, into: 0 };
    expect(connect(g, { ...c, to: 2 })).toMatch(/Too far/); expect(connect(g, c)).toBe(''); cut(g, c); expect(g.cables).toEqual([]); connect(g, c); remove(g, 1); expect(g.cables).toEqual([]); expect(g.pieces.map((p) => p.id)).toEqual([2, 3]);
  });
  it('are not needed near an outlet: the nearest in the same room', () => {
    const o = [{ id: 1, x: 0, y: 0, z: 0 }, { id: 2, x: 6, y: 0, z: 0 }], u = [{ id: 5, x: 2, y: 0, z: 0 }, { id: 6, x: 4.5, y: 0, z: 0 }, { id: 7, x: 30, y: 0, z: 0 }]; expect([...hang(o, u)]).toEqual([[5, 1], [6, 2]]); expect([...hang(o, u, (a) => a.id === 2)]).toEqual([[5, 2], [6, 2]]);
  });
});

describe('who gets how much', () => {
  it('brings panels together and splits what they give', () => {
    const { got, g } = build({ a: 'panel', b: 'panel', m: 'merger', s: 'splitter', l1: 'lamp', l2: 'lamp', l3: 'lamp' }, 'a>m', 'b>m', 'm>s', 's>l1', 's>l2', 's>l3'); for (const l of ['l1', 'l2', 'l3']) expect(got(l)).toBeCloseTo(1); expect(got('l1', NIGHT)).toBe(0); const f = flow(g, NOON); expect(f.made).toBeGreaterThan(3.8); expect(f.used).toBeCloseTo(3);
  });
  it('dims the last line of the box first when there is too little', () => {
    const { got, g, at } = build({ p: 'panel', box: 'breaker', fridge: 'fridge', porch: 'lamp', hall: 'lamp' }, 'p>box', 'box.5>porch', 'box.0>fridge', 'box.2>hall'), low: Sky = { hour: 12, gloom: 0.5 }, has = gives(at('p'), low); expect(has).toBeGreaterThan(1); expect(has).toBeLessThan(2);
    expect(got('fridge', low)).toBeCloseTo(1); expect(got('hall', low)).toBeCloseTo(has - 1); expect(got('porch', low)).toBe(0); expect(trouble(g, at('hall'), flow(g, low))).toBe('The lamp needs 1 more'); expect(trouble(g, at('porch'), flow(g, low))).toBe('The lamp gets no power');
  });
  it('never gives out more than there is, whatever hangs together', () => {
    const { g } = build({ gen: 'generator', p: 'panel', m: 'merger', b: 'battery', box: 'breaker', s: 'splitter', h: 'heater', f: 'flood', z: 'freezer', l: 'lamp' }, 'gen>m', 'p>m', 'm>b', 'b>box', 'box.0>h', 'box.1>s', 's>f', 's>z', 'box.3>l'); g.pieces[0].left = 3; g.pieces[3].left = 2;
    for (const sky of [NOON, NIGHT, { hour: 7, gloom: 0.9 }]) { const f = flow(g, sky), out = [...f.drains.values()].reduce((a, n) => a + n, 0), ins = [...f.fills.values()].reduce((a, n) => a + n, 0); expect(f.used + ins).toBeLessThanOrEqual(f.made + out + 1e-6); for (const k of f.got.values()) { expect(k).toBeGreaterThanOrEqual(0); expect(k).toBeLessThanOrEqual(1); } }
  });
});

describe('a battery', () => {
  it('fills while the generator runs, and keeps the light on when you switch it off', () => {
    const { g, at, got } = build({ gen: 'generator', b: 'battery', l1: 'lamp' }, 'gen>b', 'b>l1'); at('gen').left = 6; pass(g, 2, still(NIGHT)); expect(at('b').left).toBeCloseTo(6); expect(at('gen').left).toBeCloseTo(4);
    at('gen').off = true; expect(got('l1', NIGHT)).toBe(1); expect(lasts(g, flow(g, NIGHT))).toBeCloseTo(6); pass(g, 4, still(NIGHT)); expect(at('b').left).toBeCloseTo(2); pass(g, 3, still(NIGHT)); expect(at('b').left).toBeCloseTo(0); expect(got('l1', NIGHT)).toBe(0); expect(at('gen').left).toBeCloseTo(4);
  });
  it('comes to the same thing in one long step and in many short ones', () => { const one = build({ p: 'panel', b: 'battery', l: 'lamp' }, 'p>b', 'b>l'), many = build({ p: 'panel', b: 'battery', l: 'lamp' }, 'p>b', 'b>l'), sky = (from: number) => (t: number): Sky => ({ hour: (from + t) % 24, gloom: 0.5 }); pass(one.g, 24, sky(6)); for (let i = 0; i < 240; i++) pass(many.g, 0.1, sky(6 + i * 0.1)); expect(Math.abs(one.at('b').left! - many.at('b').left!)).toBeLessThan(0.5); });
  it('three panels and two batteries keep a fridge cold through an ordinary day and night', () => {
    const { g, at } = build({ a: 'panel', b: 'panel', c: 'panel', m: 'merger', s: 'splitter', b1: 'battery', b2: 'battery', m2: 'merger', box: 'breaker', fridge: 'fridge' }, 'a>m', 'b>m', 'c>m', 'm>s', 's>b1', 's>b2', 'b1>m2', 'b2>m2', 'm2>box', 'box.0>fridge'); at('b1').left = at('b2').left = 6; let cold = 0;
    for (let h = 0; h < 72; h += 0.25) { const sky: Sky = { hour: (20 + h) % 24, gloom: 0.6 }; pass(g, 0.25, still(sky)); if (flow(g, sky).got.get(at('fridge').id)! > 0.99) cold += 0.25; } expect(cold).toBeGreaterThan(70);
  });
});

describe('the breaker box', () => {
  it('trips the line that carries too much, after a few seconds, and only that one', () => {
    const { g, at, got } = build({ a: 'generator', b: 'generator', m: 'merger', box: 'breaker', s: 'splitter', h: 'heater', f: 'flood', l: 'lamp' }, 'a>m', 'b>m', 'm>box', 'box.1>s', 's>h', 's>f', 'box.0>l'); at('a').left = at('b').left = 5; expect(flow(g, NIGHT).lines.get(at('box').id)![1].has).toBeGreaterThan(CARRIES);
    expect(pass(g, 1 / 60, still(NIGHT))).toEqual([]); expect(pass(g, 4 / 60, still(NIGHT))).toEqual([{ id: at('box').id, line: 1 }]); expect(got('h', NIGHT)).toBe(0); expect(got('l', NIGHT)).toBe(1); expect(trouble(g, at('box'), flow(g, NIGHT))).toMatch(/Line 2 tripped/);
    at('h').off = true; flip(at('box').lines![1]); expect(at('box').lines![1].tripped).toBe(false); expect(got('f', NIGHT)).toBe(1); expect(pass(g, 2, still(NIGHT))).toEqual([]); flip(at('box').lines![1]); expect(got('f', NIGHT)).toBe(0);
  });
});

describe('water by the same rules', () => {
  it('comes from a pump that runs, stays in the tank, and waters when it is asked for', () => {
    const { g, at } = build({ p: 'intake', t: 'tank', f: 'fork', s: 'sprinkler', tap: 'tap' }, 'p>t', 't>f', 'f>s', 'f>tap'), runs: Sky = { ...NOON, pumps: new Set([at('p').id]) }; at('s').off = at('tap').off = true; pass(g, 6, still(runs)); expect(at('t').left).toBeCloseTo(30); delete at('s').off; pass(g, 3, still(NOON)); expect(at('t').left).toBeCloseTo(24); expect(flow(g, NOON).got.get(at('s').id)).toBe(1);
  });
});

describe('a save', () => {
  it('comes back as it was', () => { const { g, at } = build({ p: 'panel', b: 'battery', box: 'breaker', l: 'lamp' }, 'p>b', 'b>box', 'box.4>l'); at('b').left = 3.5; at('box').lines![4].name = 'Porch'; at('box').lines![2].tripped = true; at('l').off = true; expect(gridOf(JSON.parse(JSON.stringify(g)))).toEqual(g); });
  it('takes nothing odd', () => {
    for (const v of [undefined, null, 'x', 7, [], {}, { pieces: 'x', cables: 3 }]) expect(gridOf(v)).toEqual({ pieces: [], cables: [] });
    const g = gridOf({ pieces: [null, { id: 1, part: 'panel', x: 0, y: 0, z: 0 }, { id: 1, part: 'lamp', x: 0, y: 0, z: 0 }, { id: 2, part: 'reactor', x: 0, y: 0, z: 0 }, { id: 3, part: 'battery', x: 1, y: 0, z: 0, left: 900 }, { id: 4, part: 'lamp', x: NaN, y: 0, z: 0 }, { id: 5, part: 'toString', x: 0, y: 0, z: 0 }], cables: [{ from: 1, out: 0, to: 3, into: 0 }, { from: 3, out: 0, to: 1, into: 0 }, { from: 9, out: 0, to: 3, into: 0 }, { from: 1, out: 0.5, to: 3, into: 0 }, null] });
    expect(g.pieces.map((p) => p.id)).toEqual([1, 3]); expect(g.pieces[1].left).toBe(6); expect(g.cables).toEqual([{ from: 1, out: 0, to: 3, into: 0 }]); expect(PART_IDS.length).toBeGreaterThan(12);
  });
});
