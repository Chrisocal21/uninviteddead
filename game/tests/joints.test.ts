import { Box3, Vector3 } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { dryN, hang, takeDown } from '../src/camp/dryRack';
import { freeFor, freeOn, placeAt, slotsOf } from '../src/camp/hobs';
import { JOINTS, JOINT_IDS, isJoint } from '../src/camp/joints';
import { fitted, hung, laid, plain } from '../src/camp/jointsView';
import { PIECES } from '../src/camp/numbers';
import { prepare } from '../src/camp/prep';
import { putOn, takeOff, type Dish } from '../src/camp/recipes';
import { Pack, type ItemId } from '../src/loot/loot';

const AT = { x: 0, y: 0, z: 0 }, pack = (...all: [ItemId, number][]) => { const p = new Pack(); all.forEach(([id, n]) => p.add({ id, n })); return p; }, tris = (id: (typeof JOINT_IDS)[number]) => { let n = 0; plain(id).traverse((o) => { const g = (o as { geometry?: { index: { count: number } | null; attributes: { position: { count: number } } } }).geometry; if (g) n += (g.index?.count ?? g.attributes.position.count) / 3; }); return n; };
describe('the pieces of a deer and a rabbit', () => {
  it('are as long as they really are, and light to draw', () => { for (const id of JOINT_IDS) { const s = new Box3().setFromObject(plain(id)).getSize(new Vector3()); expect(Math.max(s.x, s.y, s.z), id).toBeGreaterThan(JOINTS[id].long * 0.9); expect(Math.max(s.x, s.y, s.z), id).toBeLessThan(JOINTS[id].long * 1.1); expect(tris(id), id).toBeLessThan(3000); } });
  it('lie flat on the grate, not floating and not sunk in', () => { for (const id of JOINT_IDS) for (const long of [Infinity, 0.21]) { const b = new Box3().setFromObject(laid(plain(id), id, long)); expect(b.min.y, id).toBeCloseTo(0, 5); expect(b.max.y, id).toBeLessThan(0.13); } });
  it('hang by their own point, with nearly all of it below', () => { for (const id of JOINT_IDS) { const b = new Box3().setFromObject(hung(plain(id), id)); expect(b.max.y, id).toBeLessThan(0.05); expect(b.min.y, id).toBeLessThan(-0.15); } });
  it('have their points on the thing itself', () => { for (const id of JOINT_IDS) { const b = new Box3().setFromObject(plain(id)).expandByScalar(0.012), j = JOINTS[id]; for (const p of [j.grip, j.second, j.place, j.hang]) if (p) expect(b.containsPoint(new Vector3(...p)), `${id} ${p}`).toBe(true); } });
  it('come out the same from a model of any size', () => { const big = plain('leg'); big.scale.setScalar(7); big.position.set(3, 2, 1); const b = new Box3().setFromObject(fitted(big, 'leg')); expect(b.getSize(new Vector3()).x).toBeCloseTo(0.5, 2); expect(b.getCenter(new Vector3()).length()).toBeLessThan(0.001); });
  it('are cut up at the table', () => {
    const p = pack(['leg', 1], ['ribs', 1], ['rabbit', 1], ['hunting', 1]); prepare('leg', p); expect(p.count('raw')).toBe(3); expect(p.count('leg')).toBe(0); prepare('ribs', p); prepare('joint', p); expect(p.count('raw')).toBe(5); expect(p.count('bones')).toBe(2);
    const h = pack(['hare', 1], ['hunting', 1]); expect(prepare('skin', h).say).toMatch(/Skinned rabbit.*Rabbit pelt.*Bone/); expect([h.count('rabbit'), h.count('pelt'), h.count('bones')]).toEqual([1, 1, 1]);
  });
});
describe('a whole leg on the grate', () => {
  it('takes two places and feeds you several times', () => {
    const p = pack(['leg', 3]), all: Dish[] = []; for (let i = 0; i < 3; i++) { const free = freeFor(all, AT, 'ring', 'roastLeg'); if (free.length) all.push(putOn(AT, 'roastLeg', 1, p, free[0])!); }
    expect(all.map(slotsOf)).toEqual([[0, 1], [2, 3]]); expect(freeOn(all, AT, 'ring', 'grate')).toEqual([]); all[0].secs = PIECES.leg.roasts + 1; expect(takeOff(all[0])![0]).toEqual({ id: 'roastLeg', n: PIECES.leg.helpings });
    const [a, b] = [placeAt('ring', 0), placeAt('ring', 1)]; expect(Math.hypot(a.u - b.u, a.v - b.v)).toBeGreaterThan(0.2);
  });
  it('needs a grate. A rabbit goes in a pan too', () => { expect(freeFor([], AT, 'bare', 'roastLeg')).toEqual([]); expect(freeFor([], AT, 'stove', 'ribs')).toEqual([]); expect(freeFor([], AT, 'stove', 'rabbit').length).toBe(2); });
});
describe('on the drying rack', () => {
  it('a leg is three pieces of dried meat, and never half of them', () => {
    const r: Parameters<typeof hang>[0] = { x: 0, z: 0, yaw: 0 } as never, p = pack(['leg', 1], ['pelt', 1]); expect(hang(r, 'leg', p)).toBe(1); expect(hang(r, 'pelt', p)).toBe(1); for (const h of r.dry!) h.h = 99;
    takeDown(r, p); expect(p.count('dried')).toBe(dryN('leg')); expect(p.count('dryPelt')).toBe(1); expect(isJoint('raw')).toBe(false);
  });
});
