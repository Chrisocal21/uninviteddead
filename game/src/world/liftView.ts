/** Draws what moves in the garage (`lift.ts`): the lift's arms, and the big door, slat by slat, up into its box. Two meshes, both only from near by. */
import { BufferAttribute, Group, Mesh, type Material } from 'three/webgpu';
import { look } from '../build/skins';
import { quad } from './facade';
import { liftArms, metal, solid } from './fittings';
import { yawOf } from './fronts';
import { Kit } from './kit';
import type { Garage } from './lift';

/** How far off each is still drawn (m), how many slats the door has, how thick it is and how far in it hangs (m). */
const FAR = { arms: 40, door: 220 }, SLATS = 18, THIN = 0.03, IN = 0.14;
/** With nothing on them the arms lie on the floor, so a car can roll out over them (m). */
const REST = -0.1;
export function createLiftView(g: Garage, material: Material) {
  const object = new Group(), { s, roll } = g, H = roll.y1; object.name = 'garage';
  const arms = new Kit(); arms.indoors = true; for (const b of g.posts) liftArms(arms, s, b); const hoist = new Mesh(arms.geometry(), material); hoist.name = 'lift arms'; hoist.castShadow = hoist.receiveShadow = true; object.add(hoist);
  const k = new Kit(), out = look('shutter', 0.75, 0.7, 0.62), back = look('shutter', 0.62, 0.6, 0.55, 0.6), bar = metal(0.12, 0.12, 0.12, 0.6); k.at(s.front.a.x, s.floor, s.front.a.z, yawOf(s.front));
  const { from: a, to: b } = roll; for (let i = 0; i < SLATS; i++) { const y0 = (i * H) / SLATS, y1 = ((i + 1) * H) / SLATS, z = -IN; quad(k, a, b, y0, y1, z, out, [0, 0, 0]); k.face([[b, y0, z - THIN], [a, y0, z - THIN], [a, y1, z - THIN], [b, y1, z - THIN]], back, [0, 0, 0]); }
  solid(k, a, b, 0, 0.06, -IN - THIN - 0.012, -IN + 0.012, bar); const leaf = new Mesh(k.geometry(), material); leaf.name = 'big door'; leaf.castShadow = leaf.receiveShadow = true; object.add(leaf);
  const at = leaf.geometry.getAttribute('position') as BufferAttribute, was = (at.array as Float32Array).slice(), top = s.floor + H; let shown = 0;
  return {
    object,
    /** `up`: how high the truck stands (m), null if there is none on it. `open`: 0 to 1. `gone`: a post was taken away. */
    show(up: number | null, open: number) {
      hoist.position.y = up === null ? REST : up; if (open === shown) return; shown = open;
      const p = at.array as Float32Array; for (let i = 1; i < p.length; i += 3) p[i] = Math.min(top, was[i] + open * H); at.needsUpdate = true; leaf.visible = open < 0.995;
    },
    update(x: number, z: number) { const far = Math.hypot(g.mid.x - x, g.mid.z - z); hoist.visible = far < FAR.arms; object.visible = far < FAR.door; },
  };
}
