/** The shortcuts that make loading shorter must not change any answer. */
import { describe, expect, it } from 'vitest';
import { OWN_LEAVES } from '../src/land/plants/cards';
import { mulberry32 } from '../src/land/util/rng';
import { breather } from '../src/land/util/breather';
import { nameOf, outdated } from '../src/land/valley/cache';
import { atLeast, boxOf, distToSegment, sdPolygon } from '../src/land/valley/geom';
import { existsSync } from 'node:fs';

const rnd = mulberry32(7), any = (r: number) => ({ x: (rnd() - 0.5) * r, z: (rnd() - 0.5) * r });

describe('distances', () => {
  it('to a stretch of line are what they always were', () => {
    for (let i = 0; i < 2000; i++) { const p = any(400), a = any(400), b = i % 9 ? any(400) : a, L = (b.x - a.x) ** 2 + (b.z - a.z) ** 2, t = L ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / L)) : 0; expect(distToSegment(p, a, b)).toBeCloseTo(Math.hypot(p.x - a.x - t * (b.x - a.x), p.z - a.z - t * (b.z - a.z)), 9); }
  });
  it('to an outline are below zero inside', () => { const square = [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 10 }, { x: 0, z: 10 }]; expect(sdPolygon({ x: 5, z: 5 }, square)).toBeCloseTo(-5, 9); expect(sdPolygon({ x: 13, z: 14 }, square)).toBeCloseTo(5, 9); });
  it('are never less than what the box round a thing says, so nothing near is passed over', () => {
    for (let i = 0; i < 3000; i++) { const outline = Array.from({ length: 3 + (i % 5) }, () => any(60)), p = any(200), box = boxOf(outline); expect(atLeast(box, p.x, p.z)).toBeLessThan(sdPolygon(p, outline)); }
  });
});

describe('the land kept in the browser', () => {
  const here = nameOf('/assets/map/concrete/', 'a1'), there = nameOf('/assets/map/rockport/', 'b2');
  it('keeps both towns', () => { expect(outdated([here, there], there)).toEqual([]); expect(outdated([here], there)).toEqual([]); });
  it('throws away an older make of the same town, and what had no name', () => { const older = nameOf('/assets/map/concrete/', 'a0'); expect(outdated([older, there, 'c3'], here)).toEqual([older, 'c3']); });
});

describe('leaves of our own', () => { it('are asked for only when the picture is there', () => { for (const k of OWN_LEAVES) expect(existsSync(`public/assets/textures/leaves/${k}.png`), k).toBe(true); }); });

describe('long work', () => {
  it('stands back now and then', async () => {
    const rest = breather(3); let frames = 0, on = true; const tick = () => { frames++; if (on) setTimeout(tick); }; setTimeout(tick);
    const end = performance.now() + 3000; while (frames < 3 && performance.now() < end) { for (const t = performance.now(); performance.now() - t < 1;); await rest(); } on = false;
    expect(frames).toBeGreaterThanOrEqual(3);
  });
});
