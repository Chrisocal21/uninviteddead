/** Draws the snares: a stick bent over, a short one beside it, and the loop of rope between them, with the rabbit that is in it. */
import { CatmullRomCurve3, Color, Group, Mesh, MeshStandardNodeMaterial, TorusGeometry, TubeGeometry, Vector3, type Object3D } from 'three/webgpu';
import type { Placed } from '../build/furnish';

const FAR = 70, tube = (p: readonly (readonly [number, number, number])[], r: number, n = 10) => new TubeGeometry(new CatmullRomCurve3(p.map((v) => new Vector3(...v))), n, r, 6), mat = (c: string, k = 0.45) => new MeshStandardNodeMaterial({ color: new Color(c).multiplyScalar(k), roughness: 0.95, metalness: 0 });
const WOOD = mat('#8a6f4d'), ROPE = mat('#c9ad7c', 0.6), FUR = mat('#9b8a72');
const stick = tube([[-0.2, -0.04, 0], [-0.2, 0.22, 0], [-0.15, 0.4, 0], [-0.02, 0.45, 0]], 0.011), peg = tube([[0.2, -0.04, 0], [0.19, 0.2, 0], [0.2, 0.3, 0]], 0.01, 6), line = tube([[-0.02, 0.45, 0], [0, 0.36, 0.004], [0, 0.29, 0]], 0.004, 6), tie = tube([[0, 0.29, 0], [0.1, 0.26, 0.01], [0.19, 0.23, 0]], 0.004, 6), loop = new TorusGeometry(0.085, 0.004, 6, 22).translate(0, 0.205, 0), slack = new TorusGeometry(0.07, 0.004, 6, 18).rotateX(-Math.PI / 2).translate(0.03, 0.012, 0.03);
/** `set`: the loop stands open. */
export function snareModel(set = true): Group { const g = new Group(); for (const [geo, m] of [[stick, WOOD], [peg, WOOD], [line, ROPE], [tie, ROPE], [set ? loop : slack, ROPE]] as const) { const one = new Mesh(geo, m); one.castShadow = one.receiveShadow = true; g.add(one); } return g; }
export function createSnares(rabbit: () => Object3D) {
  const object = new Group(), drawn = new Map<Placed, { g: Group; is: string }>(); object.name = 'snares'; let warm_: Group | null = null;
  const make = (is: string) => { const g = snareModel(is === 'set'); if (is === 'rabbit' || is === 'bad') { const r = rabbit(); r.position.set(0.04, 0.01, 0.06); r.rotation.y = 1.2; g.add(r); } if (is === 'robbed') for (let i = 0; i < 5; i++) { const tuft = new Mesh(new TorusGeometry(0.014 + 0.004 * (i % 3), 0.006, 5, 8).rotateX(Math.PI / 2), FUR); tuft.position.set(Math.cos(i * 2.3) * 0.13, 0.008, Math.sin(i * 2.3) * 0.11); g.add(tuft); } return g; };
  const show = (things: readonly Placed[]) => {
    for (const [t, d] of drawn) if (!things.includes(t)) { object.remove(d.g); drawn.delete(t); }
    for (const t of things) if (t.trap) { let d = drawn.get(t); if (d && d.is !== t.trap.is) { object.remove(d.g); d = undefined; } if (!d) { d = { g: make(t.trap.is), is: t.trap.is }; drawn.set(t, d); object.add(d.g); } d.g.position.set(t.x, t.y, t.z); d.g.rotation.y = t.yaw; }
  };
  return {
    object, show,
    update(eye: { x: number; z: number }) { for (const [t, d] of drawn) d.g.visible = Math.hypot(t.x - eye.x, t.z - eye.z) < FAR; },
    warm(at: { x: number; y: number; z: number } | null) { if (warm_) object.remove(warm_); warm_ = null; if (at) { warm_ = make('rabbit'); warm_.position.set(at.x, at.y, at.z); object.add(warm_); } },
  };
}
