/**
 * Eighteen years on one car (Chris, Dec 30, 2026: it looked too new). The paint has gone chalky where the sun gets at it, rust eats in from the sills, round the wheels and along the seams, dust lies on
 * whatever faces up, and the chrome is dull and pitted. All of it is worked out in the material from where a bit is on the car, so it opens with the doors and costs no drawing of its own.
 */
import { BufferAttribute, DoubleSide, FrontSide, MeshStandardNodeMaterial, type BufferGeometry, type Node, type Texture } from 'three/webgpu';
import { abs, attribute, clamp, float, max, min, mix, normalWorldGeometry, select, smoothstep, texture, varying, vec2, vec3, vec4 } from 'three/tsl';

/** What something is made of, for how it ages. */
export const AGES = { none: 0, paint: 1, bright: 2, rubber: 3, cloth: 4, lamp: 5 } as const;
export type Ages = keyof typeof AGES;
type F = Node<'float'>; type V3 = Node<'vec3'>;
let dirt: Texture | null = null;
/** The blotches, streaks and specks everything else in the town has. Before the first car is made. */
export const lookOfAge = (t: Texture) => { dirt = t; };
/** Tells the material where on the car each corner is, and what it is made of. `y0`: how far its zero is over the car's own. */
export function dated(g: BufferGeometry, as: Ages, y0 = 0): BufferGeometry {
  const p = g.getAttribute('position'), a = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) a.set([p.getX(i), p.getY(i) + y0, p.getZ(i), AGES[as]], i * 4);
  g.setAttribute('_old', new BufferAttribute(a, 4)); return g;
}
const seen = (at: Node<'vec2'>) => (dirt ? (texture(dirt, at) as unknown as Node<'vec4'>) : (vec4(0.5) as unknown as Node<'vec4'>));
const old = () => varying(attribute('_old', 'vec4') as Node<'vec4'>);
/** The car's own axles, sills and doors, in the metres its shape is drawn in (`carModel.ts`). */
const AXLES = [-1.5, 1.6], SEAMS = [-0.58, 0.73], ARCH = 0.43;
/** Paint, chrome, rubber and cloth in one: how rough and how metal each bit was when it was new comes with it (`finish`). */
export function agedMetal(both: boolean): MeshStandardNodeMaterial {
  const m = new MeshStandardNodeMaterial({ side: both ? DoubleSide : FrontSide }); m.name = both ? 'car, both sides' : 'car';
  const o = old(), p = o.xyz, kind = o.w, is = (k: Ages) => abs(kind.sub(AGES[k])).lessThan(0.5), new_ = varying(attribute('finish', 'vec2') as Node<'vec2'>), c = varying(attribute('color', 'vec3') as Node<'vec3'>);
  const wide = seen(vec2(p.z.mul(0.21).add(p.x.mul(0.13)), p.y.mul(0.3).add(p.x.mul(0.19)))), fine = seen(vec2(p.z.mul(0.93).add(p.x.mul(0.41)), p.y.mul(1.07).sub(p.x.mul(0.67)))), spots = wide.r.mul(0.5).add(fine.r.mul(0.5)) as unknown as F;
  const up = smoothstep(0.35, 0.92, normalWorldGeometry.y) as unknown as F, low = smoothstep(0.12, -0.27, p.y) as unknown as F, wheel = AXLES.map((a) => smoothstep(ARCH + 0.15, ARCH + 0.015, vec2(p.z.sub(a), p.y.add(0.286)).length())).reduce((a, b) => max(a, b)) as unknown as F, seam = SEAMS.map((a) => smoothstep(0.055, 0, abs(p.z.sub(a)))).reduce((a, b) => max(a, b)) as unknown as F;
  // rust: always at the bottom, often round the wheels, now and then anywhere. Before it breaks through, the paint lifts and shows what is under it
  const need = low.mul(0.46).add(wheel.mul(0.24)).add(seam.mul(0.08)).add(up.mul(0.06)).add(0.07), eaten = spots.add(need).sub(1), rust = smoothstep(0, 0.07, eaten).mul(select(is('paint'), 1, 0)) as unknown as F, lifts = smoothstep(-0.07, 0, eaten).mul(select(is('paint'), 1, 0)) as unknown as F;
  const faded = clamp(up.mul(0.42).add(0.3).add(wide.r.sub(0.5).mul(0.9)).add(fine.g.sub(0.5).mul(0.2)), 0.08, 0.9) as unknown as F, chalk = c.mul(1.25).add(vec3(0.05, 0.056, 0.056)), paint = mix(mix(c.mul(0.9), chalk, faded), vec3(0.15, 0.115, 0.085), lifts.mul(0.75)), iron = mix(vec3(0.034, 0.016, 0.009), vec3(0.115, 0.049, 0.021), fine.r) as unknown as V3;
  const pits = smoothstep(0.55, 0.72, fine.r) as unknown as F, bright = mix(c.mul(mix(0.34, 0.6, wide.r)), vec3(0.1, 0.05, 0.026), pits.mul(0.6)) as unknown as V3;
  const dust = clamp(up.mul(wide.r.mul(0.75).add(0.16)).add(low.mul(fine.g).mul(0.3)).add(up.mul(fine.r.sub(0.5)).mul(0.3)), 0, 0.72).mul(select(is('lamp'), 0.5, 1)).mul(select(is('none'), 0, 1)) as unknown as F, DUST = vec3(0.17, 0.15, 0.118);
  const was = select(is('paint'), mix(paint, iron, rust), select(is('bright'), bright, select(is('rubber'), c.mul(0.8).add(vec3(0.014, 0.0125, 0.0105)), select(is('cloth'), c.mul(mix(0.55, 0.9, wide.r)), select(is('lamp'), c.mul(0.6), c))))) as unknown as V3;
  m.colorNode = mix(was, DUST, dust);
  const rough = select(is('paint'), mix(mix(0.45, 0.82, faded), 0.96, max(rust, lifts.mul(0.6))), select(is('bright'), min(new_.x.add(mix(0.24, 0.42, wide.r)).add(pits.mul(0.3)), 0.95), max(new_.x, select(is('none'), 0, 0.5)))) as unknown as F, metal = select(is('paint'), mix(0.22, 0, max(faded, rust)), select(is('bright'), new_.y.mul(float(1).sub(pits.mul(0.7))).mul(0.8), new_.y)) as unknown as F;
  m.roughnessNode = mix(rough, 0.97, dust); m.metalnessNode = metal.mul(float(1).sub(dust)); return m;
}
/** Its windows: dust all over, more of it along the bottom and at the back. The windshield is the clearest, so you can see where you drive. */
export function agedGlass(): MeshStandardNodeMaterial {
  const m = new MeshStandardNodeMaterial({ metalness: 0.02, transparent: true, side: DoubleSide, depthWrite: false }); m.name = 'car glass';
  const p = old().xyz, cloud = seen(vec2(p.z.mul(0.5).add(p.x.mul(0.62)), p.y.mul(0.7))), fine = seen(vec2(p.x.mul(1.3).add(p.z), p.y.mul(1.4))), front = smoothstep(0.2, 0.42, p.z.add(p.y.mul(0.35)).sub(0.2)), foot = smoothstep(0.62, 0.45, p.y);
  const film = clamp(cloud.r.mul(0.3).add(fine.g.mul(0.1)).add(foot.mul(0.22)), 0, 0.6).mul(mix(1, 0.5, front)), a = film.add(0.07);
  m.colorNode = mix(vec3(0.16, 0.27, 0.3), vec3(0.24, 0.215, 0.175), film.div(a)); m.opacityNode = a; m.roughnessNode = mix(0.12, 0.75, clamp(film.mul(2.2), 0, 1)); return m;
}
