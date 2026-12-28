import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { sdPolygon } from '../src/land/valley/geom';
import { toSegment } from '../src/land/valley/generate/places';
import { sampleHeight, type HeightGrid } from '../src/land/valley/generate/shape';
import { unpack } from '../src/land/valley/real';
import { Walker, type Ground } from '../src/player/walker';
import { BRIDGES, BUILDINGS, CONCRETE } from '../src/world/concrete';
import { deckOf, onDeck, piers, railPush, walls } from '../src/world/solid';
import { buildAllPlants } from '../src/land/plants/generator';
import { solidTiles, thinned } from '../src/land/plants/solid';
import { PLANT_KINDS, TREE_KINDS } from '../src/land/plants/species';
import { INSTANCE_STRIDE, TRUNK_STRIDE, type TileData } from '../src/land/valley/types';

const file = (f: string) => { const b = gunzipSync(readFileSync(`public/assets/map/${f}.dat`)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
let g: HeightGrid, kind: Uint8Array, level: Float32Array;
const node = (v: number) => Math.min(1024, Math.max(0, Math.round((v + 800) / 1.5625)));
const depth = (x: number, z: number) => { const c = node(z) * 1025 + node(x); return kind[c] ? Math.max(0, level[c] - sampleHeight(g, x, z)) : 0; };

beforeAll(() => {
  g = { grid: 2049, size: 1600, cell: 1600 / 2048, h: unpack(file('land'), 2049, 0.02, -100) };
  level = unpack(file('level'), 1025, 0.02, -100);
  kind = new Uint8Array(file('water'), 0, 1025 * 1025);
});

describe('the real land', () => {
  it('unpacks heights stored as steps', () => {
    expect([...unpack(new Int16Array([5, 1, -2, 2]).buffer as ArrayBuffer, 2, 1, 10)]).toEqual([15, 16, 13, 15]);
  });
  it('is as high as the survey says: the river near 0, the hills well over 200 m', () => {
    let lo = Infinity, hi = -Infinity;
    for (const v of g.h) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    expect(lo).toBeGreaterThan(-6); expect(lo).toBeLessThan(0.5); expect(hi).toBeGreaterThan(250); expect(hi).toBeLessThan(300);
  });
  it('has a river that runs from the north edge to the south', () => {
    for (const [from, to] of [[0, 60], [500, 540], [960, 1024]]) { let wet = 0; for (let j = from; j < to; j++) for (let i = 0; i < 1025; i++) if (kind[j * 1025 + i] === 2) wet++; expect(wet).toBeGreaterThan(200); }
  });
  it('starts every visit on dry ground, outside the walls', () => {
    for (const { name, pos } of CONCRETE.viewpoints) { expect(depth(pos.x, pos.z), name).toBeLessThan(0.3); for (const b of BUILDINGS) expect(sdPolygon(pos, b.points), name).toBeGreaterThan(0.35); }
  });
});

describe('walls and bridges', () => {
  it('pushes a body out of a building, whichever side it is on', () => {
    const push = walls([[{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 6 }, { x: 0, z: 6 }]]);
    expect(push(-0.1, 3, 0.35)!.x).toBeCloseTo(-0.351, 2);
    expect(push(9.8, 3, 0.35)!.x).toBeCloseTo(10.351, 2);
    expect(push(-1, 3, 0.35)).toBeNull();
  });
  it('never leaves you in a wall, in any corner of the real town', () => {
    const push = walls(BUILDINGS.map((b) => b.points)), r = 0.35;
    let tried = 0, stuck = 0;
    for (const b of BUILDINGS) for (const p of b.points) for (let a = 0; a < 16; a++) {
      const x = p.x + 0.3 * Math.cos(a * 0.3927), z = p.z + 0.3 * Math.sin(a * 0.3927), o = push(x, z, r) ?? { x, z };
      tried++;
      const by = BUILDINGS.filter((c) => sdPolygon(o, c.points) < r + 0.4); // two of them: a gap narrower than a body, which the walker will not enter
      if (by.length === 1 && sdPolygon(o, by[0].points) < r - 0.02) stuck++;
    }
    expect(tried).toBeGreaterThan(10_000); expect(stuck / tried).toBeLessThan(0.01); // what is left is notches in the outlines, narrower than a body (the next test runs at them)
  });
  it('keeps you out of every house, whichever way you run at it', () => {
    const push = walls(BUILDINGS.map((b) => b.points));
    const w = new Walker({ heightAt: () => 0, waterDepthAt: () => 0, trunksNear: () => [], inside: () => true, wallPush: push });
    let deepest = Infinity;
    for (const b of BUILDINGS) {
      const cx = b.points.reduce((s, p) => s + p.x, 0) / b.points.length, cz = b.points.reduce((s, p) => s + p.z, 0) / b.points.length;
      for (let a = 0; a < 8; a++) {
        const x = cx + 45 * Math.cos(a * 0.785), z = cz + 45 * Math.sin(a * 0.785);
        if (push(x, z, 0.35)) continue;
        w.place(x, z, Math.atan2(x - cx, z - cz));
        for (let i = 0; i < 420; i++) { w.update(1 / 30, { forward: 1, strafe: i % 90 < 30 ? 1 : 0, run: true, crouch: false, jump: false }); if (i % 7 === 0) deepest = Math.min(deepest, ...BUILDINGS.filter((c) => Math.abs(c.points[0].x - w.x) < 90 && Math.abs(c.points[0].z - w.z) < 90).map((c) => sdPolygon(w, c.points))); }
      }
    }
    expect(deepest).toBeGreaterThan(0.3);
  }, 60_000);
  it('keeps every road, with its gravel edge, clear of every building', () => {
    const worst = { paved: Infinity, gravel: Infinity, track: Infinity };
    for (const b of BUILDINGS) for (const r of CONCRETE.roads!) for (let k = 1; k < r.points.length; k++) {
      const p = r.points[k - 1], q = r.points[k], n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) * 2);
      for (let s = 0; s <= n; s++) worst[r.kind] = Math.min(worst[r.kind], sdPolygon({ x: p.x + ((q.x - p.x) * s) / n, z: p.z + ((q.z - p.z) * s) / n }, b.points) - r.half);
    }
    expect(worst.paved).toBeGreaterThan(1.1); expect(worst.gravel).toBeGreaterThan(0.6);
  });
  it('has smooth roads that join up, with no kinks', () => {
    const roads = CONCRETE.roads!;
    for (const { name, points: p } of roads) for (let i = 1; i < p.length - 1; i++) {
      const a = Math.atan2(p[i].z - p[i - 1].z, p[i].x - p[i - 1].x), b = Math.atan2(p[i + 1].z - p[i].z, p[i + 1].x - p[i].x);
      expect(Math.abs(((b - a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI), `${name} at ${p[i].x}, ${p[i].z}`).toBeLessThan(0.45);
    }
    // an end is either on another road or bridge, or well away from one: never a gap
    for (const r of roads) for (const e of [r.points[0], r.points[r.points.length - 1]]) {
      const d = Math.min(...roads.filter((o) => o !== r).flatMap((o) => o.points.slice(1).map((b, i) => toSegment(e.x, e.z, o.points[i], b).d)));
      expect(d < 1 || d > 9 || Math.abs(e.x) > 800 || Math.abs(e.z) > 800 || BRIDGES.some((b) => [b.a, b.b].some((q) => Math.hypot(q.x - e.x, q.z - e.z) < 1)), `${r.name} ends ${d.toFixed(1)} m short at ${e.x}, ${e.z}`).toBe(true);
    }
  });
  it('stops you at the rail, but not under the bridge or over the rail', () => {
    const d = deckOf({ half: 3, a: { x: 0, z: 0, y: 5 }, b: { x: 20, z: 0, y: 5 } });
    expect(railPush(d, 10, 2.8, 0.35, 5.06)!.z).toBeCloseTo(2.45); expect(railPush(d, 10, -2.8, 0.35, 5.06)!.z).toBeCloseTo(-2.45);
    expect(railPush(d, 10, 3.2, 0.35, 5)!.z).toBeCloseTo(3.35);
    expect(railPush(d, 10, 2.8, 0.35, 0)).toBeNull(); expect(railPush(d, 10, 2.8, 0.35, 6.3)).toBeNull(); expect(railPush(d, 10, 0, 0.35, 5)).toBeNull();
    expect(piers(d, () => 0).length).toBe(3); expect(piers(d, () => 4).length).toBe(0);
  });
  it('holds you on a bridge and not beside it', () => {
    const d = deckOf({ half: 3, a: { x: 0, z: 0, y: 5 }, b: { x: 20, z: 0, y: 7 } });
    expect(onDeck(d, 10, 2)).toBeCloseTo(6.06); expect(onDeck(d, 10, 4)).toBe(-Infinity); expect(onDeck(d, 40, 0)).toBe(-Infinity);
  });
  it('lets you walk across both real bridges with dry feet', () => {
    expect(BRIDGES.length).toBe(2);
    for (const b of BRIDGES) {
      const deck = deckOf(b), ref: { y: number } = { y: 0 };
      const up = (x: number, z: number, feet: number) => { const y = onDeck(deck, x, z); return feet > y - 1.2 ? y : -Infinity; };
      const ground: Ground = {
        heightAt: (x, z, feet = Infinity) => Math.max(sampleHeight(g, x, z), up(x, z, feet)), waterDepthAt: (x, z) => (up(x, z, ref.y) > sampleHeight(g, x, z) ? 0 : depth(x, z)),
        trunksNear: () => [], inside: (x, z, m = 0) => Math.abs(x) < 800 - m && Math.abs(z) < 800 - m,
      };
      const w = new Walker(ground);
      w.place(b.a.x - deck.ux * 4, b.a.z - deck.uz * 4, Math.atan2(-deck.ux, -deck.uz));
      let wettest = 0;
      for (let i = 0; i < 60 * 60 && Math.hypot(w.x - b.b.x, w.z - b.b.z) > 1; i++) { ref.y = w.y; w.update(1 / 60, { forward: 1, strafe: 0, run: false, crouch: false, jump: false }); wettest = Math.max(wettest, ground.waterDepthAt(w.x, w.z)); }
      expect(Math.hypot(w.x - b.b.x, w.z - b.b.z)).toBeLessThan(1.1);
      expect(wettest).toBe(0);
    }
  });
});

describe('the woods you bump into', () => {
  const models = buildAllPlants(1), at = (kind: string, tints: number[]): TileData => ({
    tx: 0, tz: 0, trunks: new Float32Array(0),
    plants: { kind: new Uint8Array(tints.length).fill(PLANT_KINDS.indexOf(kind as never)), variant: new Uint8Array(tints.length).fill(3), data: Float32Array.from(tints.flatMap((t, i) => [i * 40, 0, 0, 0, 1, 0, 0, t, 1, 1])) },
  });
  it('are the trees that are drawn, and no others', () => {
    const tints = Array.from({ length: 200 }, (_, i) => Math.fround(Math.sin(i * 7.3))), t = at('spruce', tints), solid = solidTiles([t], models, 0.55)[0].trunks;
    const drawn = tints.flatMap((_, i) => (thinned(t.plants.data[i * INSTANCE_STRIDE + 7], i, 0.55) ? [] : [i * 40]));
    expect([...solid].filter((_, i) => i % TRUNK_STRIDE === 0)).toEqual(drawn);
    expect(drawn.length).toBeGreaterThan(70); expect(drawn.length).toBeLessThan(150);
  });
  it('are as thick as they look', () => {
    for (const k of TREE_KINDS) { const [, , r, top] = solidTiles([at(k, [0])], models, 1)[0].trunks; expect(r, k).toBeGreaterThan(0.08); expect(r, k).toBeLessThan(0.9); expect(top).toBe(Infinity); }
  });
  it('stop you at a log, and let you jump up on it', () => {
    const solid = solidTiles([at('log', [0])], models, 1)[0].trunks, posts = Array.from({ length: solid.length / TRUNK_STRIDE }, (_, i) => ({ x: solid[i * 4], z: solid[i * 4 + 1], r: solid[i * 4 + 2], top: solid[i * 4 + 3] }));
    const w = new Walker({ heightAt: () => 0, waterDepthAt: () => 0, inside: () => true, trunksNear: (x, z, r) => posts.filter((p) => Math.hypot(p.x - x, p.z - z) <= p.r + r) });
    const go = (n: number, jump: boolean) => { for (let i = 0; i < n; i++) w.update(1 / 60, { forward: 1, strafe: 0, run: false, crouch: false, jump }); };
    w.place(0.1, 3, 0); go(120, false);
    expect(w.z).toBeGreaterThan(posts[0].r); expect(w.y).toBe(0);
    for (let i = 0; i < 60 && w.z > 0; i++) go(1, true);
    for (let i = 0; i < 60; i++) w.update(1 / 60, { forward: 0, strafe: 0, run: false, crouch: false, jump: false });
    expect(w.y).toBeCloseTo(posts[0].top, 1);
    go(120, false); expect(w.z).toBeLessThan(-posts[0].r); expect(w.y).toBe(0);
  });
});
