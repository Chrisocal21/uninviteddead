import { describe, expect, it } from 'vitest';
import { HERDS, Herds, feeding, spotAt, type Herd, type Spot } from '../src/animals/herds';
import { BEASTS_MOST } from '../src/animals/share';
import { WIDE } from '../src/animals/wide';
import { MORNING } from '../src/life/needs';
import { CAMPS } from '../src/world/camps';
import { STORE } from '../src/world/cars/leaving';
import { concreteLand } from './concreteLand';

const land = concreteLand(), far = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z), kindOf = (h: Herd) => h.kind ?? 'deer';
const round = (s: Spot, r = s.r) => [{ x: s.x, z: s.z }, ...[0.5, 1].flatMap((k) => Array.from({ length: 8 }, (_, i) => ({ x: s.x + Math.cos((i * Math.PI) / 4) * r * k, z: s.z + Math.sin((i * Math.PI) / 4) * r * k })))];
describe('the deer and rabbits on all of the land', () => {
  it('come after the first herds, which keep their numbers, and are only deer and rabbits', () => {
    expect(HERDS.slice(0, 10).map((h) => h.name)).toEqual(['East bank', 'Power line', 'South field', 'West meadow', 'Camp rabbits', 'Town rabbits', 'East rabbits', 'Hill boar', 'River boar', 'The bear']); expect(HERDS.slice(10)).toEqual(WIDE);
    for (const h of WIDE) expect(['deer', 'rabbit']).toContain(kindOf(h)); expect(HERDS.reduce((n, h) => n + h.count, 0)).toBeLessThan(BEASTS_MOST); expect(new Set(WIDE.map((h) => h.name)).size).toBe(WIDE.length);
  });
  it('eat and hide on dry, level ground, never in a building, on a street or in a camp', async () => {
    const L = await land; for (const h of WIDE) for (const s of [h.feed, h.cover]) { let steep = 0; for (const p of round(s)) { const name = `${h.name}: ${p.x.toFixed()}, ${p.z.toFixed()}`; expect(L.wet(p.x, p.z), name).toBe(false); expect(L.house(p.x, p.z), name).toBeGreaterThan(0); expect(L.road(p.x, p.z), name).toBeGreaterThan(0); if (L.steep(p.x, p.z) > 0.55) steep++; }
      expect(steep, h.name).toBeLessThan(5); expect(L.place.wallPush(s.x, s.z, 1), h.name).toBeNull(); expect(L.place.inside(s.x, s.z, 30), h.name).toBe(true); for (const c of CAMPS) expect(far(c, s), h.name).toBeGreaterThan(s.r + 20); }
  });
  it('can walk from one to the other without swimming', async () => { const L = await land; for (const h of WIDE) for (const a of [h.feed, ...(h.dawn ? [h.dawn] : [])]) for (let k = 0; k <= 1; k += 0.05) expect(L.wet(a.x + (h.cover.x - a.x) * k, a.z + (h.cover.z - a.z) * k), h.name).toBe(false); });
  it('come down to a quiet street early in the morning, a few of them', async () => {
    const L = await land, some = WIDE.filter((h) => h.dawn); expect(some.length).toBeGreaterThan(2); expect(some.length).toBeLessThan(8);
    for (const h of some) { const s = h.dawn!; expect(kindOf(h)).toBe('deer'); expect(L.street(s.x, s.z).road.half, h.name).toBeLessThan(4.6); expect(L.house(s.x, s.z), h.name).toBeGreaterThan(3); expect(far(s, h.cover), h.name).toBeLessThan(160); expect([5, 7, 8, 13, 18].map((t) => spotAt(h, t))).toEqual([s, s, h.feed, h.cover, h.feed]); }
  });
  it('are near where you start, off the road', async () => {
    const L = await land; for (const [kind, most] of [['rabbit', 100], ['deer', 250]] as const) for (const t of [MORNING, 13, 18]) { const near = HERDS.filter((h) => kindOf(h) === kind).map((h) => spotAt(h, t)).sort((a, b) => far(a, STORE) - far(b, STORE))[0]; expect(far(near, STORE), `${kind} at ${t}`).toBeLessThan(most); if (t > 8) expect(L.road(near.x, near.z)).toBeGreaterThan(near.r); }
  });
  it('are never far from wherever you can walk: a rabbit within 300 m, a deer within 450 m', async () => {
    const L = await land, walks = (x: number, z: number) => !L.wet(x, z) && L.steep(x, z) <= 0.5; let spots = 0;
    for (let x = -L.half + 26; x < L.half - 24; x += 25) for (let z = -L.half + 26; z < L.half - 24; z += 25) {
      if (!walks(x, z)) continue; let n = 0; for (let i = 0; i < 16; i++) n += Number(walks(x + Math.cos(i * 0.785) * (i < 8 ? 14 : 28), z + Math.sin(i * 0.785) * (i < 8 ? 14 : 28))); if (n < 9) continue; spots++; // not a ledge on a cliff
      for (const [kind, most] of [['rabbit', 300], ['deer', 450]] as const) for (const at of ['feed', 'cover'] as const) expect(Math.min(...HERDS.filter((h) => kindOf(h) === kind).map((h) => far(h[at], { x, z }))), `${kind} from ${x}, ${z}`).toBeLessThanOrEqual(most + 15);
    }
    expect(spots).toBeGreaterThan(5000);
  }, 30_000);
  it('each find a place to stand, and only those near somebody think', async () => {
    const L = await land; for (const t of [6, 8, 13]) { const h = new Herds(L.place, t); for (const a of h.animals) { const s = spotAt(HERDS[a.herd], t); expect(L.place.waterDepthAt(a.x, a.z), HERDS[a.herd].name).toBe(0); expect(L.place.wallPush(a.x, a.z, 0.5), HERDS[a.herd].name).toBeNull(); expect(far(a, s), HERDS[a.herd].name).toBeLessThan(s.r * 3); }
      const was = h.animals.map((a) => [a.x, a.z]); for (let k = 0; k < 40; k++) h.update(0.1, t, STORE, { ...STORE, crouching: false, running: false, moving: false }); h.animals.forEach((a, i) => { if (far({ x: was[i][0], z: was[i][1] }, STORE) > 300) expect([a.x, a.z]).toEqual(was[i]); }); }
    expect(feeding(MORNING)).toBe(true);
  }, 30_000);
});
