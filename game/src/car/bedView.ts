/** Draws what stands in the bed of the El Cajon: slatted crates with the crops in them, cases of cans, packs, bedrolls and animals. The crates, cases and packs are made here; the crops, the bedroll and the animals are the game's own models. */
import { BufferAttribute, CapsuleGeometry, Color, Euler, Group, type InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial, Quaternion, Vector3, type BufferGeometry, type Material, type Object3D } from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CropId } from '../farm/garden';
import type { Stack } from '../loot/loot';
import { look } from '../world/fronts';
import { Kit } from '../world/kit';
import type { Carcass } from '../animals/limp';
import type { AnimalView } from '../animals/animalView';
import { CELLS, big, heightOf, placeOf, type Box, type Game, type Stowed } from './bed';
import { BED } from './car';
import { Bedload } from './heap';

const SLAT = [look('wood', 1, 0.84, 0.62), look('wood', 0.86, 0.7, 0.5)], POST = look('wood', 0.6, 0.48, 0.36), CARD = look('plain', 0.33, 0.22, 0.12, 0.95), INSIDE = look('plain', 0.2, 0.135, 0.075, 0.95), BAND = look('plain', 0.5, 0.32, 0.08, 0.8), CLOTH = ['#4a4a34', '#5b4632', '#36424a'];
/** Half a crate across and along, and how high its sides are (m). */
const W = 0.165, L = 0.27, H = 0.27;
const CAN: Partial<Record<string, string>> = { beer: '#a8782c', soda: '#4b6a72', energyDrink: '#20242a' };

function crate(k: Kit) {
  for (let i = 0; i < 3; i++) { const y = 0.02 + i * 0.092, s = SLAT[i % 2]; for (const e of [-1, 1]) { k.box(e * W, y, 0, 0.014, 0.068, L * 2, s); k.box(0, y, e * L, W * 2, 0.068, 0.014, s); } }
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(x * (W - 0.02), 0, z * (L - 0.02), 0.028, H, 0.028, POST);
  for (let i = -1; i <= 1; i++) k.box(i * 0.1, 0.012, 0, 0.094, 0.012, L * 2 - 0.02, SLAT[1]);
}
function cardboard(k: Kit) {
  const h = 0.13;
  for (const e of [-1, 1]) { k.box(e * W, 0, 0, 0.008, h, 0.42, CARD); k.box(0, 0, e * 0.21, W * 2, h, 0.008, CARD); k.box(e * (W + 0.005), 0.045, 0, 0.004, 0.04, 0.42, BAND); k.box(0, 0.045, e * 0.215, W * 2, 0.04, 0.004, BAND); }
  k.box(0, 0.001, 0, W * 2, 0.006, 0.42, INSIDE);
}
const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1) => new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(s, s, s));
/** One shape in one color, to be joined with others. */
function tinted(g: BufferGeometry, color: string, place: Matrix4, dark = 1): BufferGeometry {
  const c = new Color(color).multiplyScalar(dark), n = g.getAttribute('position').count, rgb = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) rgb.set([c.r, c.g, c.b], i * 3);
  g.deleteAttribute('uv'); g.setAttribute('color', new BufferAttribute(rgb, 3)); g.clearGroups();
  return (g.index ? g.toNonIndexed() : g).applyMatrix4(place);
}
/** A hiker's pack lying on its back: the body, a lid, two side pockets, a front pocket, straps and a rolled mat. */
function backpack(color: string): BufferGeometry[] {
  const soft = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 2, r);
  return [
    tinted(soft(0.3, 0.2, 0.44, 0.07), color, at(0, 0.11, 0)), tinted(soft(0.29, 0.21, 0.13, 0.05), color, at(0, 0.115, -0.2), 0.75), tinted(soft(0.2, 0.09, 0.22, 0.04), color, at(0, 0.215, 0.05), 0.85),
    ...[-1, 1].flatMap((s) => [tinted(soft(0.07, 0.13, 0.2, 0.03), color, at(s * 0.155, 0.1, 0.08), 0.8), tinted(soft(0.024, 0.012, 0.42, 0.004), '#1c1a17', at(s * 0.085, 0.215, -0.02)), tinted(soft(0.03, 0.02, 0.03, 0.004), '#77736a', at(s * 0.085, 0.232, -0.13))]),
    tinted(new CapsuleGeometry(0.055, 0.2, 4, 10), '#6b6a58', at(0, 0.09, 0.235, 0, 0, Math.PI / 2)),
  ];
}
/** Cans standing in a case, four across. */
const cans = (stacks: Stack[]) => stacks.flatMap((s) => Array.from({ length: s.n }, () => s.id)).slice(0, 24).flatMap((id, i) => {
  const x = ((i % 4) - 1.5) * 0.078, z = (Math.floor(i / 4) - 2.5) * 0.067, can = (r: number, h: number, y: number, c: string) => tinted(new CapsuleGeometry(r, h, 1, 9), c, at(x, y, z));
  return [can(0.03, 0.065, 0.065, CAN[id] ?? '#8a867c'), can(0.024, 0.075, 0.069, '#a7a59e')];
});

/** One pack to lie on the roof rack, shorter than the ones in the bed. */
export function createBundles(): (i: number) => Object3D {
  const soft = new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }), made = CLOTH.map((c) => { const all = backpack(c), g = mergeGeometries(all)!; all.forEach((x) => x.dispose()); return g.scale(1, 1, 0.78); });
  return (i) => { const m = new Mesh(made[i % made.length], soft), o = new Group(); m.castShadow = m.receiveShadow = true; m.rotation.y = Math.sin(i * 7.3) * 0.12; o.add(m); return o; };
}
export type BedView = { object: Group; /** What is in it now. A deer you have just laid in comes down while you watch. */ show(all: Stowed[]): void; update(dt: number): void; /** The deer in it, as round things to look at. */ lying(): (readonly [number, number, number, number])[]; /** Lights up one place, or none. */ point(cell: number | null): void };
export function createBedView(from: { worn: Material; pile(stacks: { id: CropId; n: number }[], half: number, long: number): Group; bedroll(): Object3D; carcass(g: Game): Object3D; limp: AnimalView['limp'] }): BedView {
  const object = new Group(), things = new Group(), soft = new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }), spots = Array.from({ length: CELLS }, (_, i) => placeOf(i)), made: BufferGeometry[] = [], heaps: InstancedMesh[] = [];
  const mark = new Mesh(new RoundedBoxGeometry(0.34, 0.006, 0.56, 1, 0.003), new MeshStandardNodeMaterial({ color: '#e8dfc8', emissive: '#e8dfc8', emissiveIntensity: 0.25, transparent: true, opacity: 0.22, depthWrite: false }));
  object.name = 'truck bed'; mark.visible = false; object.add(things, mark);
  const mesh = (g: BufferGeometry, m: Material) => { const o = new Mesh(g, m); o.castShadow = o.receiveShadow = true; made.push(g); things.add(o); };
  let shown = '', was: Stowed[] = [], old = false, bodies: ReturnType<AnimalView['limp']>[] = []; const load = new Bedload(), bend = () => bodies.forEach((b, i) => b.bend(load.heap, i));
  return {
    object,
    point(cell) { mark.visible = cell !== null; if (cell !== null) { const deer = cell === 0 && !old; mark.position.set(spots[cell].x, BED.floor + 0.012 + heightOf(was, cell), spots[cell].z); mark.scale.set(deer ? 2.1 : 1, 1, deer ? 3.1 : 1); (mark.material as MeshStandardNodeMaterial).opacity = deer ? 0.09 : 0.22; } },
    update(dt) { if (load.heap.still) return; load.heap.update(dt); bend(); },
    lying: () => [...load.balls()],
    show(all) {
      const now = JSON.stringify(all);
      if (now === shown) return;
      load.set(all, shown !== ''); shown = now; was = all; old = all.some((s) => s.at < 6 && !big(s)); things.clear(); for (const g of made.splice(0)) g.dispose(); for (const h of heaps.splice(0)) h.dispose();
      const kit = new Kit(), bits: BufferGeometry[] = [], boxes: Record<Box, (s: { at: number; stacks: Stack[] }, x: number, y: number, z: number, turn: number) => void> = {
        crate: (s, x, y, z, turn) => {
          kit.at(x, y, z, turn); crate(kit);
          const heap = from.pile(s.stacks as { id: CropId; n: number }[], W - 0.03, L - 0.04);
          heap.position.set(x, y + 0.026, z); heap.rotation.y = turn; things.add(heap); for (const h of heap.children as InstancedMesh[]) { h.visible = h.count > 0; heaps.push(h); }
        },
        case: (s, x, y, z, turn) => { kit.at(x, y, z, turn); cardboard(kit); for (const g of cans(s.stacks)) bits.push(g.applyMatrix4(at(x, y, z, 0, turn))); },
        bag: (s, x, y, z, turn) => { for (const g of backpack(CLOTH[s.at % CLOTH.length])) bits.push(g.applyMatrix4(at(x, y, z, 0, turn * 3))); },
      };
      for (const s of all) {
        const { x, z } = spots[s.at], y = BED.floor + heightOf(all, s.at), turn = Math.sin(s.at * 7.3) * 0.045; // nothing is set down quite straight
        if ('box' in s) boxes[s.box](s, x, y, z, turn);
        else if ('roll' in s) { const o = from.bedroll(); o.scale.set(0.28, 1, 0.62); o.position.set(x, y, z); things.add(o); }
        else if (!big(s)) { const o = from.carcass(s.game); o.rotation.y = 0.4; o.position.set(x, y, z); things.add(o); }
      }
      bodies = all.filter(big).sort((a, b) => a.at - b.at).map((s) => { const b = from.limp((s as { game: Game }).game as Game & { kind: Carcass }); things.add(b.object); return b; }); bend();
      if (kit.triangles) mesh(kit.geometry(), from.worn);
      if (bits.length) { mesh(mergeGeometries(bits)!, soft); for (const g of bits) g.dispose(); }
    },
  };
}
