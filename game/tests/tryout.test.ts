import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Piece } from '../src/build/pieces';
import { loudness } from '../src/tryout/mix';
import { asText, flip, fresh, restore, wayOf } from '../src/tryout/picks';
import { GROUPS, ROWS, rowOf, waysOf } from '../src/tryout/rows';
import { Cover } from '../src/weather/cover';
import { Keeper, LEAST, LOW, Rain } from '../src/weather/rain';
import { CELL, CELLS, OPEN, Roofs, ROWS as AT_ONCE, WIDE } from '../src/weather/roofs';
import { SHORT } from '../src/weather/shower';

describe('what there is to try', () => {
  it('gives every row what is there now, a way to have nothing, and at most four choices', () => {
    for (const r of ROWS) { const w = waysOf(r); expect(w[0]).toBe('now'); expect(r.none || w.includes('off')).toBe(true); expect(r.choices.length).toBeLessThanOrEqual(4); expect(new Set(w).size).toBe(w.length); }
    expect(new Set(ROWS.map((r) => r.id)).size).toBe(ROWS.length);
  });
  it('has the file and the license of every choice, and each file is in the credits', () => {
    const credits = readFileSync('public/assets/CREDITS.md', 'utf8');
    for (const r of ROWS) for (const c of r.choices) {
      expect(c.by, `${r.id} ${c.id}`).toMatch(/CC0|CC BY 4\.0|MIT|public domain|Made by us/); expect([c.file, c.made, c.owls, c.look, c.ground].filter(Boolean)).toHaveLength(1);
      if (c.file) { expect(existsSync(`public/assets/audio/${c.file}.ogg`), c.file).toBe(true); expect(credits).toContain(`${c.file.replace('try/', '')}.ogg`); }
    }
    expect(existsSync('../licenses/allweatherjs-LICENSE.txt')).toBe(true);
  });
  it('has no car and no truck in it', () => { expect(JSON.stringify(GROUPS)).not.toMatch(/\b(car|truck|engine|motor)\b/i); });
});

describe('what you picked', () => {
  it('goes round a row both ways', () => {
    const s = fresh(), all = waysOf(rowOf('wind')), seen = ['now'];
    for (let i = 1; i < all.length; i++) { s.on.wind = flip(s, 'wind', 1); seen.push(wayOf(s, 'wind')); }
    expect(seen).toEqual(all); expect(flip(s, 'wind', 1)).toBe('now'); delete s.on.wind; expect(flip(s, 'wind', -1)).toBe(all.at(-1));
  });
  it('comes back out of the browser, without what is not known any more', () => {
    const s = fresh(); s.on.river = 'soft'; s.picked.river = { way: 'soft' }; s.picked.wind = { way: 'none', why: 'too hissy' }; s.loud.river = 0.8; s.pin = 'wind';
    expect(restore(JSON.parse(JSON.stringify(s)))).toEqual(s);
    expect(restore({ on: { river: 'gone', what: 'x' }, picked: { wind: { way: 3 } }, loud: { river: 99 }, pin: 'what' })).toEqual(fresh());
    for (const v of [null, undefined, 3, 'x', []]) expect(restore(v)).toEqual(fresh());
  });
  it('says it in plain words', () => {
    const s = fresh(); expect(asText(s)).toBe(''); s.picked.wind = { way: 'none', why: 'Too hissy' }; s.picked.river = { way: 'soft' }; s.loud.river = 0.8;
    expect(asText(s)).toBe('My picks from Try things out:\nOutside, wind: none of these. Too hissy\nOutside, river: Softer stream, 80% as loud');
  });
});

describe('how loud it is where you stand', () => {
  const here = { gust: 0.5, strength: 0.5, heightAboveGround: 1.7, riverDistance: 200, forestAround: 0, sunElevation: 30, inside: false };
  it('has the river by the river, the woods in the woods, and less of it all indoors', () => {
    expect(loudness(here).river).toBe(0); expect(loudness({ ...here, riverDistance: 5 }).river).toBeGreaterThan(0.9); expect(loudness(here).woods).toBe(0); expect(loudness({ ...here, forestAround: 0.8 }).woods).toBeGreaterThan(0.5);
    expect(loudness({ ...here, gust: 1 }).wind).toBeGreaterThan(loudness({ ...here, gust: 0 }).wind); expect(loudness(here).crickets).toBe(0); expect(loudness({ ...here, sunElevation: -20 }).crickets).toBe(1);
    const near = { ...here, riverDistance: 5, forestAround: 0.5 }, a = loudness(near), b = loudness({ ...near, inside: true }); for (const k of ['wind', 'woods', 'river', 'rainSound'] as const) expect(b[k]).toBeLessThan(a[k]);
  });
});

describe('the roof over you', () => {
  // a flat roof 4 by 2 m at 3 m, a slope beside it from 3 down to 2 m, and a wall
  const at = [0, 3, 0, 4, 3, 0, 4, 3, 2, 0, 3, 2, 0, 3, 2, 4, 3, 2, 4, 2, 4, 0, 2, 4, 20, 0, 0, 20, 5, 0, 24, 0, 0], of = [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 8, 9, 10];
  it('is where it is drawn, slopes too, and a wall is none', () => {
    const c = new Cover({ at, of }); expect(c.roofAt(2, 1)).toBeCloseTo(3, 5); expect(c.roofAt(2, 3)!).toBeGreaterThan(2.35); expect(c.roofAt(2, 3)!).toBeLessThan(2.65); expect(c.roofAt(-1, 1)).toBeNull(); expect(c.roofAt(22, 0.1)).toBeNull();
    expect(c.dry(2, 1.7, 1)).toBe(true); expect(c.dry(2, 3.5, 1)).toBe(false); expect(c.dry(9, 1.7, 9)).toBe(false);
  });
  it('works across the edges of its tiles, and on the far side of the map', () => {
    for (const [x, z] of [[0, 0], [-700, 512], [688, -704]]) {
      const c = new Cover({ at: [-8, 3, -8, 8, 3, -8, 8, 3, 8, -8, 3, 8].map((v, i) => v + (i % 3 === 0 ? x : i % 3 === 2 ? z : 0)), of: [0, 1, 2, 0, 2, 3] });
      for (let i = -7.6; i < 8; i += 0.7) for (let j = -7.6; j < 8; j += 0.7) expect(c.roofAt(x + i, z + j)).toBeCloseTo(3, 4);
      expect(c.roofAt(x + 8.6, z)).toBeNull(); expect(c.roofAt(x, z - 8.6)).toBeNull();
    }
  });
  it('counts what you built, and forgets it once it is gone', () => {
    const c = new Cover({ at: [], of: [] }), p = (kind: Piece['kind'], more: Partial<Piece> = {}) => ({ kind, x: 10, y: 3, z: 10, yaw: 0, w: 3, d: 3, mat: 0, paint: 0, up: 0, ...more }) as Piece;
    c.built([p('slope'), p('foundation', { x: 20 })]); const low = c.roofAt(10, 11.2)!, high = c.roofAt(10, 8.8)!; expect(low).toBeGreaterThan(3); expect(high).toBeGreaterThan(low + 1); expect(c.roofAt(20, 10)).toBeNull();
    c.built([]); expect(c.roofAt(10, 10)).toBeNull();
  });
  it('keeps the cab of a truck dry, turned as it stands', () => {
    const c = new Cover({ at: [], of: [] }); c.cab = { x: 5, z: 5, yaw: Math.PI / 2, wide: 2, long: 4, top: 2 }; expect(c.roofAt(6.8, 5)).toBe(2); expect(c.roofAt(5, 6.8)).toBeNull(); c.cab = null; expect(c.roofAt(5, 5)).toBeNull();
  });
});

describe('rain that never slows the game down', () => {
  const run = (k: Keeper, fps: number, secs: number, raining = true) => { for (let t = 0; t < secs; t += 1 / fps) k.frame(1 / fps, raining); };
  it('leaves a fast computer alone', () => { const k = new Keeper(); run(k, 60, 120); expect(k.share).toBe(1); });
  it('gives way step by step on a slow one, and stops at the least', () => { const k = new Keeper(); run(k, LOW - 8, 5); expect(k.share).toBeLessThan(1); expect(k.share).toBeGreaterThan(LEAST); run(k, 20, 60); expect(k.share).toBe(LEAST); });
  it('does not mind one slow moment, and does nothing while it is dry', () => { const k = new Keeper(); run(k, 60, 5); run(k, 15, 0.6); run(k, 60, 5); expect(k.share).toBe(1); run(k, 20, 60, false); expect(k.share).toBe(1); });
  it('comes back when there is plenty of room, and waits longer each time', () => {
    const k = new Keeper(); run(k, 40, 3.5); const low = k.share; expect(low).toBeLessThan(1); run(k, 60, 60); expect(k.share).toBe(low); run(k, 90, 400); expect(k.share).toBe(1);
  });
  it('comes and goes, wets the ground, and it dries', () => {
    const r = new Rain(); for (let i = 0; i < 900; i++) r.update(0.1, 0.8); expect(r.falls).toBe(0.8); expect(r.wet).toBeCloseTo(0.8, 2);
    for (let i = 0; i < 300; i++) r.update(0.1, 0); expect(r.falls).toBe(0); expect(r.wet).toBeGreaterThan(0.4); for (let i = 0; i < 2000; i++) r.update(0.1, 0); expect(r.wet).toBe(0);
  });
});

describe('the map of the roofs for the drops', () => {
  const porch = (x: number, z: number) => (x > 2 && x < 5 && z > -1 && z < 3 ? 12.6 : null), at = (r: Roofs, x: number, z: number) => r.map[Math.floor((z - r.z) / CELL) * CELLS + Math.floor((x - r.x) / CELL)];
  it('knows how high the roof is, and where the sky is open', () => {
    const r = new Roofs(porch); expect(r.update(0.1, 10, 0.1, CELLS)).toBe(true); expect(r.made).toBe(1); expect(at(r, 3.5, 1)).toBeCloseTo(2.6, 4); expect(at(r, 0, 0)).toBe(OPEN); expect(at(r, 3.5, 3.6)).toBe(OPEN); expect(r.x).toBeCloseTo(-WIDE / 2, 5);
  });
  it('is made a few rows at a time, and the old one stays until the new one is done', () => {
    const r = new Roofs(porch); r.update(0, 10, 0, CELLS); const before = r.x; let n = 1; while (!r.update(6, 10, 0)) { n++; expect(r.x).toBe(before); expect(at(r, 3.5, 1)).toBeCloseTo(2.6, 4); }
    expect(n).toBe(CELLS / AT_ONCE); expect(r.x).toBeCloseTo(before + 6, 5); expect(at(r, 3.5, 1)).toBeCloseTo(2.6, 4);
  });
});

describe('the looks of the rain', () => {
  const looks = rowOf('rainLook').choices.map((c) => c.look!);
  it('has short drops: none falls further than a hand and a half while it is drawn', () => { for (const l of looks) expect(9.65 * l.long * 1.35).toBeLessThan(0.3); });
  it('never draws a drop as a long streak, however close: at most a fourteenth of the picture', () => { expect(Math.atan(SHORT) / ((70 * Math.PI) / 180)).toBeLessThan(1 / 14); });
  it('has a drizzle that is finer than a downpour', () => { const [drizzle, steady, pour] = looks; expect(drizzle.fine[1]).toBeLessThan(steady.fine[1]); expect(steady.fine[1]).toBeLessThan(pour.fine[1]); expect(drizzle.fine[1]).toBeLessThan(pour.fine[0]); });
});
