import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Box3, Vector3, type Mesh, type Object3D } from 'three/webgpu';
import { beforeAll, describe, expect, it } from 'vitest';
import { dryN, hang, takeDown } from '../src/camp/dryRack';
import { freeFor, freeOn, placeAt, slotsOf } from '../src/camp/hobs';
import { ANCHOR_NODES, JOINTS, JOINT_IDS, isJoint, type JointId } from '../src/camp/joints';
import { hung, laid, middled } from '../src/camp/jointsView';
import { PIECES } from '../src/camp/numbers';
import { prepare } from '../src/camp/prep';
import { putOn, takeOff, type Dish } from '../src/camp/recipes';
import { Pack, type ItemId } from '../src/loot/loot';

const AT = { x: 0, y: 0, z: 0 }, pack = (...all: [ItemId, number][]) => { const p = new Pack(); all.forEach(([id, n]) => p.add({ id, n })); return p; };
/** The model in the game's folder, without its pictures: those need a browser. */
const glb = async (id: JointId) => { const b = readFileSync(`public/assets/${JOINTS[id].file}.glb`), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()) as { images?: { bufferView: number }[]; textures?: unknown; samplers?: unknown; materials?: unknown; meshes: { primitives: { material?: unknown }[] }[] }, pictures = j.images!.length; for (const k of ['images', 'textures', 'samplers', 'materials'] as const) delete j[k]; for (const m of j.meshes) for (const p of m.primitives) delete p.material; let t = JSON.stringify(j); while (t.length % 4) t += ' '; const js = Buffer.from(t), rest = b.subarray(20 + n), h = Buffer.alloc(20); h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(20 + js.length + rest.length, 8); h.writeUInt32LE(js.length, 12); h.writeUInt32LE(0x4e4f534a, 16); const all = Buffer.concat([h, js, rest]); return { scene: (await new GLTFLoader().parseAsync(all.buffer.slice(all.byteOffset, all.byteOffset + all.length) as ArrayBuffer, '')).scene, pictures, size: b.length }; };
const files = new Map<JointId, Awaited<ReturnType<typeof glb>>>(), made = new Map<JointId, Object3D>(); beforeAll(async () => { for (const id of JOINT_IDS) { const f = await glb(id); files.set(id, f); made.set(id, middled(f.scene)); } });
const point = (id: JointId, which: keyof typeof ANCHOR_NODES) => made.get(id)!.getObjectByName(ANCHOR_NODES[which])?.getWorldPosition(new Vector3());
describe('the pieces of a deer and a rabbit', () => {
  it('are as long as they really are, and light to load and to draw', () => { for (const id of JOINT_IDS) { const s = new Box3().setFromObject(made.get(id)!).getSize(new Vector3()); expect(s.x, id).toBe(Math.max(s.x, s.y, s.z)); expect(Math.abs(s.x - JOINTS[id].long), id).toBeLessThan(0.01); let n = 0; made.get(id)!.traverse((o) => { if ((o as Mesh).isMesh) n += (o as Mesh).geometry.index!.count / 3; }); expect(n, id).toBeLessThanOrEqual(1500); expect(files.get(id)!.size, id).toBeLessThan(130_000); } });
  it('have no holes', () => { for (const id of JOINT_IDS) made.get(id)!.traverse((o) => { if (!(o as Mesh).isMesh) return; const g = (o as Mesh).geometry, p = g.getAttribute('position'), at = (i: number) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e5)).join(), edges = new Map<string, number>(); for (let i = 0; i < g.index!.count; i += 3) { const v = [0, 1, 2].map((k) => at(g.index!.getX(i + k))); for (let k = 0; k < 3; k++) { const e = [v[k], v[(k + 1) % 3]].sort().join('|'); edges.set(e, (edges.get(e) ?? 0) + 1); } } expect([...edges.values()].filter((n) => n === 1).length, id).toBe(0); }); });
  it('lie flat on the grate, not floating and not sunk in', () => { for (const id of JOINT_IDS) for (const long of [Infinity, 0.3]) { const b = new Box3().setFromObject(laid(made.get(id)!, id, long)); expect(b.min.y, id).toBeCloseTo(0, 5); } });
  it('hang by their own point, with nearly all of it below', () => { for (const id of JOINT_IDS) { const b = new Box3().setFromObject(hung(made.get(id)!)); expect(b.max.y, id).toBeLessThan(0.11); expect(b.min.y, id).toBeLessThan(-0.18); expect(b.min.y, id).toBeGreaterThan(-0.9); } });
  it('have their points where the table says', () => {
    for (const id of JOINT_IDS) { const b = new Box3().setFromObject(made.get(id)!).expandByScalar(0.01); for (const w of ['grip', 'second', 'place', 'hang'] as const) { const p = point(id, w); if (id === 'rabbit' && w === 'second') expect(p).toBeUndefined(); else expect(b.containsPoint(p!), `${id} ${w}`).toBe(true); } expect(Math.abs(point(id, 'place')!.y - b.min.y - 0.01), id).toBeLessThan(0.002); }
    expect(point('leg', 'grip')!.x).toBeGreaterThan(0.2); expect(point('leg', 'hang')!.x).toBeGreaterThan(point('leg', 'grip')!.x); expect(point('leg', 'second')!.x).toBeLessThan(-0.1); expect(point('ribs', 'grip')!.z).toBeLessThan(-0.05); expect(point('rabbit', 'grip')!.x).toBeGreaterThan(0.1); expect(point('pelt', 'hang')!.x).toBeGreaterThan(0.15);
  });
  it('are cut up at the table', () => {
    const p = pack(['leg', 1], ['ribs', 1], ['rabbit', 1], ['hunting', 1]); prepare('leg', p); expect(p.count('raw')).toBe(3); expect(p.count('leg')).toBe(0); prepare('ribs', p); prepare('joint', p); expect(p.count('raw')).toBe(5); expect(p.count('bones')).toBe(2);
    const h = pack(['hare', 1], ['hunting', 1]); expect(prepare('skin', h).say).toMatch(/Skinned rabbit.*Rabbit pelt.*Bone/); expect([h.count('rabbit'), h.count('pelt'), h.count('bones')]).toEqual([1, 1, 1]);
  });
});
describe('a whole leg on the grate', () => {
  it('takes two places and feeds you several times', () => {
    const p = pack(['leg', 3]), all: Dish[] = []; for (let i = 0; i < 3; i++) { const free = freeFor(all, AT, 'ring', 'roastLeg'); if (free.length) all.push(putOn(AT, 'roastLeg', 1, p, free[0])!); }
    expect(all.map((d) => slotsOf(d, 'ring'))).toEqual([[0, 1], [2, 3]]); expect(freeOn(all, AT, 'ring', 'grate')).toEqual([]); all[0].secs = PIECES.leg.roasts + 1; expect(takeOff(all[0])![0]).toEqual({ id: 'roastLeg', n: PIECES.leg.helpings });
    const [a, b] = [placeAt('ring', 0), placeAt('ring', 1)]; expect(Math.hypot(a.u - b.u, a.v - b.v)).toBeGreaterThan(0.2);
  });
  it('needs a grate. A rabbit goes in a pan too', () => { expect(freeFor([], AT, 'bare', 'roastLeg')).toEqual([]); expect(freeFor([], AT, 'stove', 'ribs')).toEqual([]); expect(freeFor([], AT, 'stove', 'rabbit').length).toBe(2); expect(freeFor([], AT, 'ring', 'rabbit')).toEqual([0, 2]); const p = pack(['rabbit', 1]); expect(freeFor([putOn(AT, 'rabbit', 1, p, 0)!], AT, 'stove', 'rabbit')).toEqual([1]); });
});
describe('on the drying rack', () => {
  it('a leg is three pieces of dried meat, and never half of them', () => {
    const r: Parameters<typeof hang>[0] = { x: 0, z: 0, yaw: 0 } as never, p = pack(['leg', 1], ['pelt', 1]); expect(hang(r, 'leg', p)).toBe(1); expect(hang(r, 'pelt', p)).toBe(1); for (const h of r.dry!) h.h = 99;
    takeDown(r, p); expect(p.count('dried')).toBe(dryN('leg')); expect(p.count('dryPelt')).toBe(1); expect(isJoint('raw')).toBe(false);
  });
});
