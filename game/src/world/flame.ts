/** Fire: a few soft tongues that turn to face you, with sparks above them, all in one draw. */
import { BufferAttribute, BufferGeometry, Mesh, MeshBasicNodeMaterial, Sphere, Vector3, type Node } from 'three/webgpu';
import { attribute, cameraPosition, mix, modelWorldMatrix, mx_noise_float, positionGeometry, smoothstep, time, uniform, vec3, vec4 } from 'three/tsl';
import { mulberry32 } from '../land/util/rng';

/** x, z: where a tongue stands. Half its width and its height (m). */
const TONGUES = [[0, 0, 0.19, 0.7], [0.1, 0.05, 0.12, 0.44], [-0.1, 0.06, 0.13, 0.5], [0.02, -0.1, 0.11, 0.38], [-0.05, -0.04, 0.15, 0.58]] as const, SPARKS = 9;
function geometry(): BufferGeometry {
  const rnd = mulberry32(41), at: number[] = [], corner: number[] = [], what: number[] = [], index: number[] = [];
  const sheet = (x: number, y: number, z: number, wide: number, high: number, spark: number) => {
    const n = at.length / 3, seed = rnd();
    for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { at.push(x, y, z); corner.push(u, v); what.push(wide, high, seed, spark); }
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  for (const [x, z, wide, high] of TONGUES) sheet(x, 0.05, z, wide, high, 0);
  for (let i = 0; i < SPARKS; i++) sheet((rnd() - 0.5) * 0.16, 0.2, (rnd() - 0.5) * 0.16, 0.005, 0.01, 1);
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3)); g.setAttribute('corner', new BufferAttribute(new Float32Array(corner), 2)); g.setAttribute('what', new BufferAttribute(new Float32Array(what), 4)); g.setIndex(index);
  g.boundingSphere = new Sphere(new Vector3(0, 0.7, 0), 1.3); return g;
}
export function createFlames() {
  const dim = uniform(1), corner = attribute<'vec2'>('corner', 'vec2'), what = attribute<'vec4'>('what', 'vec4'), u = corner.x, v = corner.y, seed = what.z, spark = what.w;
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: 2, forceSinglePass: true });
  // It stands up, and leans half way toward an eye that looks down on it.
  const to = cameraPosition.sub(modelWorldMatrix.mul(vec4(positionGeometry, 1)).xyz).normalize(), right = vec3(to.z.add(1e-4), 0, to.x.negate()).normalize(), up = vec3(0, 1, 0).add(to.mul(to.y.mul(-0.5))).normalize();
  const life = time.mul(seed.mul(0.25).add(0.45)).add(seed.mul(17)).fract(), drift = vec3(seed.mul(40).add(life.mul(6)).sin(), 0, seed.mul(71).add(life.mul(5)).cos()).mul(life.mul(0.16)).add(vec3(0, life.mul(1.25), 0));
  const sway = time.mul(2.3).add(seed.mul(20)).sin().mul(0.05).mul(v.mul(v));
  m.positionNode = positionGeometry.add(right.mul(u.mul(what.x).add(sway.mul(spark.oneMinus())))).add(up.mul(v.mul(what.y))).add(drift.mul(spark));
  // Two layers of noise climb through it: a slow one bends it, a quick one eats into its edges.
  const slow = mx_noise_float(vec3(u.mul(1.2).add(seed.mul(71)), v.mul(1.6).sub(time.mul(1.6)), seed.mul(33))), quick = mx_noise_float(vec3(u.mul(2.8).sub(seed.mul(57)), v.mul(3.6).sub(time.mul(3.1)), seed.mul(91)));
  const wide = v.oneMinus().pow(0.8).mul(smoothstep(-0.22, 0.2, v)).mul(0.8), body = u.add(slow.mul(v).mul(0.7)).abs().div(wide.max(0.001)).oneMinus(), heat = body.add(quick.mul(v.mul(0.75).add(0.3))).clamp(0, 1).toVar();
  const ember = mix(vec3(0.34, 0.018, 0), vec3(1, 0.17, 0.012), smoothstep(0.02, 0.32, heat)), bright = mix(ember, vec3(1, 0.5, 0.09), smoothstep(0.28, 0.68, heat)), color = mix(bright, vec3(1, 0.8, 0.42), smoothstep(0.68, 1, heat).mul(v.oneMinus()));
  m.colorNode = mix(color, vec3(1, 0.42, 0.08), spark).mul(dim) as unknown as Node<'vec3'>;
  m.opacityNode = mix(smoothstep(0.03, 0.4, heat).mul(smoothstep(1, 0.7, v)).mul(0.94), life.oneMinus(), spark);
  const g = geometry();
  const all: Mesh[] = [], at = new Vector3();
  return { one: () => { const f = new Mesh(g, m); f.name = 'flames'; all.push(f); return f; },
    /** Under something that cooks they stay low, and under nothing they stand up again. */
    low(under: readonly { x: number; z: number; tall: number }[]) { for (const f of all) { if (!f.parent) continue; f.getWorldPosition(at); const d = under.find((u) => Math.hypot(u.x - at.x, u.z - at.z) < 0.6); f.scale.y = f.scale.x * (d ? d.tall : 1); } },
    /** Fire keeps its color, however far your eyes have opened for the dark. */ see(exposure: number) { dim.value = Math.min(1.25, 3 / exposure); } };
}
