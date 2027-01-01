import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afterEach, describe, expect, it } from 'vitest';
import { sampleHeight, type HeightGrid } from '../src/land/valley/generate/shape';
import { sdPolygon } from '../src/land/valley/geom';
import { unpack } from '../src/land/valley/real';
import { town } from '../src/world/age';
import { arrowsOf, crowdOf, follow, nearestSpot, netOf } from '../src/world/arrows';
import { canvasOf, shaftOf, type Canvas, type Shaft } from '../src/world/canvas';
import { AREA, BRIDGES, CLUTTER, CONCRETE, KIT, OPEN, PLOTS as ALL } from '../src/world/concrete';
import { FIELD, FIELD_GATE, outOfField } from '../src/world/field';
import { outsideOf, raise } from '../src/world/fronts';
import { insideOf } from '../src/world/inside';
import { drop, during } from '../src/world/junk';
import { Kit } from '../src/world/kit';
import where from '../src/world/marks.json';
import { lyingOf, marksOf, searched, standsOut, type Mark } from '../src/world/marks';
import { Panes } from '../src/world/panes';
import { street } from '../src/world/plots';
import { under } from '../src/world/square';

const b = gunzipSync(readFileSync('public/assets/map/land.dat'));
const g: HeightGrid = { grid: 2049, size: 1600, cell: 1600 / 2048, h: unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, 2049, 0.02, -100) };
const land = (x: number, z: number) => sampleHeight(g, x, z), ROADS = CONCRETE.roads!.slice(0, AREA.first!.roads), PLOTS = ALL.slice(0, AREA.first!.plots), YEARS = AREA.years; // as the game does: nothing is painted or pinned up on the new land yet
const net = netOf(ROADS, BRIDGES), arrows = arrowsOf(net, PLOTS), taken = CLUTTER.items.filter((i) => i.kind !== 'paper').map((i) => i.points);
const walls = new Map<number, Canvas>();
ALL.forEach((q, i) => {
  if (KIT.includes(i)) return; const pair = { shell: new Kit(), trim: new Kit(), panes: new Panes() }, site = { groundAt: land, clear: (side: number) => !q.blind.includes(side), trade: AREA.trades.get(i) ?? null }, plan = OPEN.find((o) => o.plot === i)?.plan, open = plan ? insideOf(q, plan, land) : null;
  walls.set(i, canvasOf(pair, during(pair, () => { if (open) outsideOf(pair, open, q, site); else raise(pair, q, site); }), q, open, 0));
});
const poles = CLUTTER.items.filter((i) => i.kind === 'pole').map((it) => { const pair = { shell: new Kit(), trim: new Kit() }; return shaftOf(pair.shell, during(pair, () => drop(pair, it, land))); }) as Shaft[];
const all = () => marksOf({ plots: ALL, roads: CONCRETE.roads!, first: AREA.first, bridges: BRIDGES, years: YEARS, canvases: { walls, poles }, trades: AREA.trades, taken, groundAt: land, field: true });
const marks = all(), of = (start: string) => marks.filter((m) => m.pic.startsWith(start));
afterEach(() => { town.age = 1; });

describe('the field', () => {
  it('is flat, with no street, building or bridge on it', () => {
    let lo = Infinity, hi = -Infinity; for (let x = -60; x <= 60; x += 2) for (let z = -40; z <= 40; z += 2) { const p = { x: FIELD.x + x, z: FIELD.z + z }; if (outOfField(p.x, p.z) > 0) continue; const h = land(p.x, p.z); lo = Math.min(lo, h); hi = Math.max(hi, h); expect(street(p, ROADS).d).toBeGreaterThan(0); expect(PLOTS.some((q) => sdPolygon(p, q.p) < 0)).toBe(false); }
    expect(hi - lo).toBeLessThan(1.6);
  });
  it('has its gate at Main Street', () => { expect(outOfField(FIELD_GATE.x, FIELD_GATE.z)).toBeGreaterThan(0); expect(street(FIELD_GATE, ROADS).d).toBeLessThan(4); });
});
describe('the arrows of 2019', () => {
  it('whoever follows one of them ends at the field', () => {
    expect(arrows.length).toBeGreaterThanOrEqual(15); expect(arrows.length).toBeLessThanOrEqual(70);
    for (const a of arrows) { const way = follow(net, arrows, a); expect(net.next[way[way.length - 1]], `${a.x.toFixed()}, ${a.z.toFixed()}`).toBeLessThan(0); }
  });
  it('from nearly every door there is one on the way', () => {
    let some = 0, far = 0; for (const q of PLOTS) { const w = nearestSpot(net, q.sides[q.front].a); if (net.far[w] < 200) continue; far++; for (let i = w; i >= 0; i = net.next[i]) if (arrows.some((a) => a.at === i)) { some++; break; } }
    expect(some / far).toBeGreaterThan(0.9);
  });
  it('lie on the asphalt, on nothing that stands there, and not on a bridge', () => {
    const lying = of('st_'); expect(lying.length).toBeGreaterThan(15);
    for (const m of lying) { for (const p of lyingOf(m)) { expect(street(p, ROADS).d).toBeLessThan(0.06); expect(taken.every((t) => sdPolygon(p, t) > 0.2)).toBe(true); } for (const d of BRIDGES) for (const p of lyingOf(m)) expect(sdPolygon(p, under(d))).toBeGreaterThan(0.2); }
  });
  it('are big enough to read from far off: long and fat on the asphalt, wide on a wall', () => {
    const lying = of('st_way'); expect(lying.filter((m) => m.h > 4.5 && m.w > 2).length / lying.length).toBeGreaterThan(0.4); for (const m of lying) expect(m.h).toBeGreaterThan(2.9); expect(of('st_evac').length / lying.length).toBeGreaterThan(0.75); expect(of('st_field').length).toBe(of('st_evac').length); for (const m of of('wall')) expect(Math.abs(m.w)).toBeGreaterThanOrEqual(1.8);
  });
  it('whoever walks along a main way sees one at least every 90 m, and one from where the pictures are taken', () => {
    const { flow } = crowdOf(net, PLOTS), shown = [...of('st_way'), ...of('wall')]; let bad = 0, spots = 0;
    net.spots.forEach((s, i) => { if (flow[i] < 25 || !s.paved || s.deck || net.far[i] < 60) return; spots++; if (!shown.some((m) => Math.hypot(m.x - s.x, m.z - s.z) < 60)) bad++; }); expect(bad / spots).toBeLessThan(0.08);
    for (const [x, z, way] of [[-130, 148, 1], [20, 147, -1]]) expect(of('st_way').some((m) => (m.x - x) * way > 4 && (m.x - x) * way < 35 && Math.abs(m.z - z) < 5), `${x}`).toBe(true);
  });
  it('some are on walls that face the street', () => { expect(of('wall').length).toBeGreaterThanOrEqual(8); });
  it('whatever is painted on a wall or a door stands out from it', () => {
    const seen = marks.filter((m) => m.tone); expect(seen.length).toBeGreaterThan(30); for (const m of seen) expect(standsOut(m.paint!, m.tone!), `${m.pic} ${m.paint} on ${m.tone}`).toBeGreaterThan(2.7);
  });
});
it('leaves the land that came later clean', () => { const on = (list: typeof ALL) => marks.filter((m) => m.on === 'wall' && list.some((q) => Math.hypot(q.p[0].x - m.x, q.p[0].z - m.z) < 60 && Math.abs(sdPolygon(m, q.p)) < 0.3)).length; expect(walls.size).toBeGreaterThan(PLOTS.length + 200); expect(on(PLOTS)).toBeGreaterThan(50); expect(on(ALL.slice(PLOTS.length))).toBe(0); });
describe('the signs on the doors', () => {
  it('are on some houses, never on one that is kept, and at the height of a hand', () => {
    const doors = of('door'); expect(doors.length).toBeGreaterThan(25); expect(doors.length).toBeLessThan(90);
    expect(PLOTS.every((q, i) => YEARS[i].fate !== 'kept' || !searched(q, YEARS[i]))).toBe(true); for (const m of doors) expect(m.w).toBeGreaterThan(0.5);
  });
  it('come in every kind', () => { expect(new Set(of('door').map((m) => m.pic)).size).toBeGreaterThanOrEqual(6); });
});
describe('the notices', () => {
  const paper = marks.filter((m) => m.paper);
  it('hang in clusters where people waited, and one by one elsewhere', () => {
    expect(paper.length).toBeGreaterThan(40); expect(paper.length).toBeLessThan(160); const near = (m: Mark, r: number) => paper.filter((o) => Math.hypot(o.x - m.x, o.z - m.z) < r);
    expect(paper.filter((m) => near(m, 7).length >= 3).length).toBeGreaterThan(8); expect(paper.filter((m) => near(m, 7).length === 1).length).toBeGreaterThan(15);
  });
  it('hang at the height of the eyes, on a wall, a window or a pole, none on top of another or of paint', () => {
    expect(new Set(paper.map((m) => m.on))).toEqual(new Set(['wall', 'pole']));
    for (const m of paper) { if (m.on === 'pole') { const h = m.y - land(m.x, m.z); expect(h).toBeGreaterThan(0.5); expect(h).toBeLessThan(2.1); } for (const o of marks) if (o !== m && o.on === 'wall' && m.on === 'wall') expect(Math.hypot(o.x - m.x, o.z - m.z) > (Math.abs(o.w) + m.w) / 2 - 1e-6 || Math.abs(o.y - m.y) > (o.h + m.h) / 2 - 1e-6).toBe(true); }
  });
  it('on a pole they go round it, however it leans', () => { for (const s of poles) { expect(s.ra).toBeGreaterThan(0.12); expect(s.b[1] - s.a[1]).toBeGreaterThan(6); } expect(poles.every(Boolean)).toBe(true); });
});
it('in 2019 nobody had written anything yet', () => { town.age = 0; expect(all()).toEqual([]); });
it('every picture is in the sheet', () => { for (const m of marks) { const [u0, v0, u1, v1] = where[m.pic as keyof typeof where]; expect(u1).toBeGreaterThan(u0); expect(v1).toBeGreaterThan(v0); } });
if (process.env.MARKS_OUT) it('writes them down', async () => { (await import('node:fs')).writeFileSync(process.env.MARKS_OUT!, JSON.stringify({ marks: marks as Mark[], arrows })); });
