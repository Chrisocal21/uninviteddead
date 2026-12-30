/** Draws the camps: Chris's camp gear, and a tarp and log seats made here. */
import { Box3, ConeGeometry, Group, Mesh, MeshBasicNodeMaterial, MeshStandardMaterial, type Material, type Object3D, type PerspectiveCamera, Vector3 } from 'three/webgpu';
import { mx_noise_float, positionLocal, positionWorld, time, uniform, vec3 } from 'three/tsl';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mulberry32 } from '../land/util/rng';
import { CAMPS, TARP, inCamp, type Camp, type Prop } from './camps';
import { look, type V } from './fronts';
import { Kit } from './kit';
import { ROOM, layOut, lidAt, longOf, shown } from './chest';
import type { ItemId, Stack } from '../loot/loot';

const FILES: Prop[] = ['campfire', 'campfire_grate', 'cooking_tripod', 'cooking_pot', 'frying_pan', 'bedroll', 'storage_chest', 'table_rustic'], IRON: Prop[] = ['campfire_grate', 'cooking_tripod', 'cooking_pot', 'frying_pan'];
/** The bedroll came at half its real length. */
const SCALE: Partial<Record<Prop, number>> = { bedroll: 2 };
/** Camps further off than this are not drawn (m). */
const FAR = 170;
const SHEETS = [look('plain', 0.1, 0.16, 0.1, 0.75), look('plain', 0.07, 0.12, 0.22, 0.7), look('plain', 0.3, 0.24, 0.15, 0.8)], BARK = look('wood', 0.42, 0.34, 0.27), POLE = look('wood', 0.55, 0.46, 0.36), CUT = look('wood', 0.95, 0.8, 0.6), ROPE = look('plain', 0.4, 0.36, 0.28);

/** One thing as it lies in a chest: true to size, along the chest, on its flattest side. What stands by itself and fits stays standing. */
export function lying(thing: Object3D, id: ItemId): { object: Group; size: Vector3 } {
  const o = thing.clone(), object = new Group(), turn = new Group(), box = new Box3(), size = new Vector3(), long = longOf(id);
  o.visible = true; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); turn.add(o); object.add(turn);
  object.updateMatrixWorld(true); box.setFromObject(object).getSize(size);
  const k = long / Math.max(size.x, size.y, size.z), stands = size.y >= size.x && size.y >= size.z && size.y * k < 0.13;
  if (!stands) { if (size.y > Math.min(size.x, size.z)) { if (size.x < size.z) turn.rotation.z = Math.PI / 2; else turn.rotation.x = Math.PI / 2; } object.updateMatrixWorld(true); box.setFromObject(object).getSize(size); if (size.z > size.x) { const up = new Group(); up.rotation.y = Math.PI / 2; up.add(turn); object.add(up); } }
  object.scale.setScalar(k); object.updateMatrixWorld(true); box.setFromObject(object).getSize(size); const mid = box.getCenter(new Vector3());
  const holder = new Group(); object.position.set(-mid.x, -box.min.y, -mid.z); holder.add(object); return { object: holder, size };
}

function build(c: Camp, groundAt: (x: number, z: number) => number): Kit {
  const k = new Kit(), rnd = mulberry32(c.seed + 9);
  for (const p of c.parts) {
    const at = inCamp(c, p.x, p.z);
    k.at(at.x, groundAt(at.x, at.z), at.z, c.yaw + p.yaw);
    if (p.what === 'log') { // eight sided, with pale cut ends
      const n = 8, r = 0.19, at8 = (i: number, x: number): V => [x, r - 0.02 + Math.sin((i / n) * Math.PI * 2) * r, -Math.cos((i / n) * Math.PI * 2) * r];
      for (let i = 0; i < n; i++) k.face([at8(i, -0.8), at8(i, 0.8), at8(i + 1, 0.8), at8(i + 1, -0.8)].reverse(), BARK);
      const end = (x: number) => Array.from({ length: n }, (_, i) => at8(i, x));
      k.face(end(0.8), CUT); k.face(end(-0.8).reverse(), CUT);
    }
    if (p.what !== 'tarp') continue;
    const { half: h, front: f, back: b, high, low } = TARP, sheet = SHEETS[Math.floor(rnd() * SHEETS.length)], under = { ...sheet, tint: sheet.tint!.map((t) => t * 0.55) as V }, N = 4, M = 4;
    const cloth = (i: number, j: number): V => { const u = i / N, v = j / M, sag = Math.sin(u * Math.PI) * (0.05 + 0.13 * Math.sin(v * Math.PI)); return [-h + 2 * h * u, high + (low - high) * v - sag, f + (b - f) * v]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const q = [cloth(i, j), cloth(i + 1, j), cloth(i + 1, j + 1), cloth(i, j + 1)]; k.face(q, sheet); k.face([...q].reverse().map(([x, y, z]) => [x, y - 0.012, z] as V), under); }
    for (const s of [-1, 1]) { k.beam([(h - 0.03) * s, -0.3, f - 0.02], [(h - 0.03) * s, high + 0.1, f - 0.02], 0.07, 0.07, POLE, [0, 0, 1]); k.beam([(h - 0.03) * s, high, f], [(h + 0.45) * s, 0, f + 0.9], 0.015, 0.015, ROPE); k.box((h + 0.45) * s, -0.1, f + 0.9, 0.04, 0.24, 0.04, POLE); }
    k.beam([-h - 0.12, high - 0.01, f - 0.03], [h + 0.12, high + 0.02, f - 0.03], 0.055, 0.055, POLE);
  }
  return k;
}

export type Campsites = { object: Group; /** What a chest shows inside. */ things: Map<ItemId, Object3D>; /** The chest here has been opened, and this is in it. `now`: it was open before you came. */ chest(c: Camp, inside: readonly Stack[], now?: boolean): void; /** One of everything a chest can show, here, so all of it is drawn once before play; null puts it away. */ warm(at: { x: number; y: number; z: number } | null): void; /** Its fire burns, or goes out. */ burn(c: Camp, on: boolean): void; /** Lays these things in a chest's room, as many as fit under the lid. */ fill(into: Group, stacks: readonly Stack[], seed?: number): void; /** Another of the same. */ copy(what: Prop): Object3D; /** Another fire's flames. */ flames(): Object3D; /** Flames keep their color, however far your eyes have opened for the dark. */ see(exposure: number): void; update(camera: PerspectiveCamera, dt: number): void };
export async function createCamps(groundAt: (x: number, z: number) => number, worn: Material): Promise<Campsites> {
  const models = new Map<Prop, Object3D>(await Promise.all(FILES.map(async (n): Promise<[Prop, Object3D]> => {
    const { scene } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/props/${n}.glb`), g = new Group();
    scene.scale.setScalar(SCALE[n] ?? 1); scene.updateMatrixWorld(true);
    scene.position.y = -new Box3().setFromObject(scene).min.y; // stands on its lowest point
    scene.traverse((o) => { if (!(o instanceof Mesh)) return; o.castShadow = o.receiveShadow = true; if (o.material instanceof MeshStandardMaterial) { o.material.metalness = 0; o.material.roughness = IRON.includes(n) ? 0.6 : 0.95; } });
    g.add(scene);
    return [n, g];
  })));
  const dim = uniform(1), flame = new ConeGeometry(0.13, 0.5, 7, 4, true).translate(0, 0.25, 0), burning = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: 2, forceSinglePass: true });
  { const up = positionLocal.y.mul(2), n = mx_noise_float(vec3(positionWorld.x.mul(7), positionLocal.y.mul(5).sub(time.mul(4)), positionWorld.z.mul(7))); burning.positionNode = positionLocal.add(vec3(n.mul(up).mul(0.09), n.mul(up).mul(0.12), n.mul(up).mul(-0.07))); burning.colorNode = dim.mul(vec3(0.62, up.oneMinus().mul(0.2).add(0.05), up.oneMinus().max(0).pow(3).mul(0.05))); burning.opacityNode = up.oneMinus().add(n.mul(0.5)).clamp(0, 0.85); }
  const flames = () => { // a big flame and three small ones
    const fire = new Group();
    for (const [x, z, s] of [[0, 0, 1], [0.11, 0.06, 0.62], [-0.1, 0.07, 0.7], [0.02, -0.12, 0.55]]) { const f = new Mesh(flame, burning); f.position.set(x, 0.07, z); f.scale.setScalar(s); fire.add(f); }
    return fire;
  };
  const object = new Group(), all = CAMPS.map((c) => {
    const g = new Group(), inside = new Group(), chest: { lid: Object3D | null; inside: Group; t: number | null; key: string } = { lid: null, inside, t: null, key: '' }, kit = new Mesh(build(c, groundAt).geometry(), worn);
    kit.castShadow = kit.receiveShadow = true; g.add(kit);
    for (const p of c.parts) {
      if (p.what === 'log' || p.what === 'tarp') continue;
      const m = models.get(p.what)!.clone(), at = inCamp(c, p.x, p.z);
      m.position.set(at.x, groundAt(at.x, at.z) + (p.up ?? -0.015), at.z); m.rotation.y = c.yaw + p.yaw;
      if (p.what === 'storage_chest') { chest.lid = m.getObjectByName('lid') ?? null; m.add(inside); }
      g.add(m);
    }
    const fire = flames();
    fire.position.set(c.x, groundAt(c.x, c.z), c.z); fire.visible = false; g.add(fire);
    g.name = 'camp'; object.add(g);
    return { c, g, fire, chest };
  });
  object.name = 'camps';
  const things: Campsites['things'] = new Map(), samples = new Group(); samples.visible = false; object.add(samples);
  const fill: Campsites['fill'] = (into, stacks, seed = 1) => {
    const all_ = stacks.flatMap((s) => (things.has(s.id) ? Array.from({ length: shown(s) }, () => lying(things.get(s.id)!, s.id)) : []));
    into.clear(); layOut(all_.map((a) => a.size)).forEach((at, i) => { const { object: o, size } = all_[i]; if (i && at.y + size.y > ROOM.high) return; o.position.set(at.x, at.y, at.z); o.rotation.y = Math.sin(i * 5.3 + seed) * 0.05; o.traverse((m) => { m.receiveShadow = true; }); into.add(o); });
  };
  return {
    object, things,
    chest(c, stacks, now) {
      const { chest } = all.find((a) => a.c === c)!, key = JSON.stringify(stacks); chest.t ??= now ? 99 : 0; if (key === chest.key) return; chest.key = key;
      fill(chest.inside, stacks, c.seed);
    }, fill,
    warm(at) { if (!at) { samples.visible = false; samples.clear(); return; } for (const [id, o] of things) samples.add(lying(o, id).object); samples.position.set(at.x, at.y, at.z); samples.visible = true; },
    copy: (what) => models.get(what)!.clone(), flames, see(exposure) { dim.value = Math.min(1, 2.7 / exposure); }, burn(c, on) { for (const a of all) if (a.c === c) a.fire.visible = on; }, update({ position: p }, dt) {
      for (const { c, g, chest } of all) { g.visible = Math.hypot(p.x - c.x, p.z - c.z) < FAR; if (chest.t === null || !chest.lid) continue; if (chest.t < 3) chest.t += dt; chest.lid.rotation.x = -lidAt(chest.t); chest.inside.visible = chest.t > 0; }
    },
  };
}
