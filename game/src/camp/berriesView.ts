/** Draws the berries on the bushes that have some, near you. */
import { BufferAttribute, Group, IcosahedronGeometry, InstancedMesh, Matrix4, MeshStandardNodeMaterial, BufferGeometry, Quaternion, Vector3 } from 'three/webgpu';
import { mulberry32 } from '../land/util/rng';
import type { Bush } from './bedroll';
import { bears, berryKey } from './berries';

/** Drawn this near (m), and looked over again after you have gone this far. */
const REACH = 26, STEP = 3, MANY = 90;
/** One bush's worth: little balls all over a dome 1 m across and 1 m high. */
function cluster(n: number, size: number): BufferGeometry {
  const rnd = mulberry32(77), ball = new IcosahedronGeometry(size, 1), p = ball.getAttribute('position'), pos: number[] = [], nor: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, up = 0.35 + 0.62 * rnd(), out = 0.62 * Math.sqrt(1 - (up - 0.3) ** 2) * (0.85 + 0.15 * rnd()), x = Math.cos(a) * out, z = Math.sin(a) * out;
    for (let k = 0; k < p.count; k++) { const v = [p.getX(k), p.getY(k), p.getZ(k)]; pos.push(v[0] + x, v[1] + up, v[2] + z); nor.push(...v.map((c) => c / size)); }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); return g;
}
export function createBerries(near: (x: number, z: number, r: number) => Bush[], bare: (key: string) => boolean) {
  const object = new Group(), of = (n: number, size: number, color: string) => { const m = new InstancedMesh(cluster(n, size), new MeshStandardNodeMaterial({ color, roughness: 0.4 }), MANY); m.count = 0; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; object.add(m); return m; };
  const salal = of(34, 0.028, '#2c2350'), salmon = of(26, 0.016, '#c8501f'), was = new Vector3(Infinity, 0, 0), m4 = new Matrix4(), q = new Quaternion(), at = new Vector3(), size = new Vector3(); object.name = 'berries';
  const put = (all: Bush[]) => {
    for (const [mesh, kind] of [[salal, 'blueberry'], [salmon, 'bush']] as const) {
      const some = all.filter((b) => b.kind === kind).slice(0, MANY); some.forEach((b, i) => mesh.setMatrixAt(i, m4.compose(at.set(b.x, b.y, b.z), q, size.set(b.high, b.high, b.high)))); mesh.count = some.length; mesh.instanceMatrix.needsUpdate = true;
    }
  };
  const show = (eye: { x: number; z: number }) => { was.set(eye.x, 0, eye.z); put(near(eye.x, eye.z, REACH).filter((b) => bears(b.kind, b) && !bare(berryKey(b)))); };
  return {
    object, show,
    update(eye: { x: number; z: number }) { if (Math.hypot(eye.x - was.x, eye.z - was.z) > STEP) show(eye); },
    warm(p: { x: number; y: number; z: number } | null) { put(p ? (['blueberry', 'bush'] as const).map((kind) => ({ ...p, kind, high: 0.6 })) : []); was.x = Infinity; },
  };
}
