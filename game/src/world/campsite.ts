/** Draws the camps: Chris's camp gear, and a tarp and log seats made here. */
import { Box3, Group, Mesh, MeshStandardMaterial, type Material, type Object3D, type PerspectiveCamera } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mulberry32 } from '../land/util/rng';
import { CAMPS, TARP, inCamp, type Camp, type Prop } from './camps';
import { look, type V } from './fronts';
import { Kit } from './kit';

const FILES: Prop[] = ['campfire', 'campfire_grate', 'cooking_tripod', 'cooking_pot', 'frying_pan', 'bedroll', 'storage_chest', 'table_rustic'], IRON: Prop[] = ['campfire_grate', 'cooking_tripod', 'cooking_pot', 'frying_pan'];
/** The bedroll came at half its real length. */
const SCALE: Partial<Record<Prop, number>> = { bedroll: 2 };
/** Camps further off than this are not drawn (m). */
const FAR = 170;
const SHEETS = [look('plain', 0.1, 0.16, 0.1, 0.75), look('plain', 0.07, 0.12, 0.22, 0.7), look('plain', 0.3, 0.24, 0.15, 0.8)], BARK = look('wood', 0.42, 0.34, 0.27), POLE = look('wood', 0.55, 0.46, 0.36), CUT = look('wood', 0.95, 0.8, 0.6), ROPE = look('plain', 0.4, 0.36, 0.28);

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

export type Campsites = { object: Group; update(camera: PerspectiveCamera): void };
export async function createCamps(groundAt: (x: number, z: number) => number, worn: Material): Promise<Campsites> {
  const models = new Map<Prop, Object3D>(await Promise.all(FILES.map(async (n): Promise<[Prop, Object3D]> => {
    const { scene } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/props/${n}.glb`), g = new Group();
    scene.scale.setScalar(SCALE[n] ?? 1); scene.updateMatrixWorld(true);
    scene.position.y = -new Box3().setFromObject(scene).min.y; // stands on its lowest point
    scene.traverse((o) => { if (!(o instanceof Mesh)) return; o.castShadow = o.receiveShadow = true; if (o.material instanceof MeshStandardMaterial) { o.material.metalness = 0; o.material.roughness = IRON.includes(n) ? 0.6 : 0.95; } });
    g.add(scene);
    return [n, g];
  })));
  const object = new Group(), all = CAMPS.map((c) => {
    const g = new Group(), kit = new Mesh(build(c, groundAt).geometry(), worn);
    kit.castShadow = kit.receiveShadow = true; g.add(kit);
    for (const p of c.parts) {
      if (p.what === 'log' || p.what === 'tarp') continue;
      const m = models.get(p.what)!.clone(), at = inCamp(c, p.x, p.z);
      m.position.set(at.x, groundAt(at.x, at.z) + (p.up ?? -0.015), at.z); m.rotation.y = c.yaw + p.yaw;
      g.add(m);
    }
    g.name = 'camp'; object.add(g);
    return { c, g };
  });
  object.name = 'camps';
  return { object, update({ position: p }) { for (const { c, g } of all) g.visible = Math.hypot(p.x - c.x, p.z - c.z) < FAR; } };
}
