/**
 * Draws what people wrote on the town (`marks.ts`, `notices.ts` say what and where): paint on the asphalt and on walls, and paper. All of it is one mesh with one material, so it is one drawing for the whole town.
 * It lies on top of whatever is there, with see-through edges. The picture (`tools/assets/marks.py`) shows it the way it was in 2019. What the sun and the rain did to it follows from its age here.
 */
import { BufferAttribute, BufferGeometry, DoubleSide, LinearMipmapLinearFilter, Mesh, MeshStandardNodeMaterial, SRGBColorSpace, Texture, type Node } from 'three/webgpu';
import { attribute, float, luminance, mix, normalWorldGeometry, positionWorld, smoothstep, texture, uv, varying, vec2, vec3 } from 'three/tsl';
import type { Tier } from '../land';
import { rained } from '../land/world/wet';
import where from './marks.json';
import type { Mark } from './marks';

/** How far over what it lies on (m), and how big the squares are it follows the ground in. */
const OVER = 0.02, STEP = 0.45;
class Sheet {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; worn: number[] = []; paint: number[] = []; idx: number[] = [];
  /** `nx` by `ny` squares. `at(i, j)`: where a corner is, from 0 to 1 to the right and up, and which way it looks. */
  grid(nx: number, ny: number, { pic, paint = [1, 1, 1] }: Mark, worn: readonly [number, number, number] | ((i: number) => readonly [number, number, number]), at: (i: number, j: number) => readonly [number, number, number, number, number, number]) {
    const [u0, v0, u1, v1] = where[pic], first = this.pos.length / 3;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const [x, y, z, a, b, c] = at(i / nx, j / ny); this.pos.push(x, y, z); this.nor.push(a, b, c); this.uv.push(u0 + ((u1 - u0) * i) / nx, v0 + ((v1 - v0) * j) / ny); this.worn.push(...(typeof worn === 'function' ? worn(i / nx) : worn)); this.paint.push(...paint); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = first + j * (nx + 1) + i, b = a + 1, c = b + nx + 1, d = a + nx + 1; this.idx.push(a, b, c, a, c, d); }
  }
  geometry(): BufferGeometry {
    const g = new BufferGeometry(); for (const [name, list, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['uv', this.uv, 2], ['_worn', this.worn, 3], ['_paint', this.paint, 3]] as const) g.setAttribute(name, new BufferAttribute(new Float32Array(list), n));
    g.setIndex(new BufferAttribute(new Uint32Array(this.idx), 1)); g.computeBoundingSphere(); return g;
  }
}
/** The shape of all of them. `groundAt`: the paint on a street follows it. `starts`: gets where in it each one begins. */
export function marksShape(marks: readonly Mark[], groundAt: (x: number, z: number) => number, starts: number[] = []): BufferGeometry {
  const s = new Sheet();
  for (const m of marks) {
    starts.push(s.idx.length);
    const lot = Math.abs(Math.sin(m.x * 12.9898 + m.z * 78.233) * 43758.5453) % 1, worn = [m.age, lot, m.paper ? 1 : 0] as const;
    if (m.on === 'street') {
      // wheels went over it on two tracks: they took most of the orange off there, which was thin from the start (told to the material as less than no paper)
      const d = 0.4, thin = m.paint && m.paint[0] > 1.8 * m.paint[1] ? 1 : 0.25, rub = (i: number) => [m.age, lot, -thin * Math.exp(-(((Math.abs(i - 0.5) * m.w - 0.8) / 0.42) ** 2))] as const; s.grid(Math.ceil(m.w / STEP) * 2, Math.ceil(m.h / 0.6), m, rub, (i, j) => { const a = (i - 0.5) * m.w, b = (j - 0.5) * m.h, x = m.x - a * m.uz + b * m.ux, z = m.z + a * m.ux + b * m.uz, gx = (groundAt(x + d, z) - groundAt(x - d, z)) / (2 * d), gz = (groundAt(x, z + d) - groundAt(x, z - d)) / (2 * d), l = Math.hypot(gx, 1, gz); return [x, groundAt(x, z) + OVER, z, -gx / l, 1 / l, -gz / l]; });
      continue;
    }
    const c = Math.cos(m.turn), t = Math.sin(m.turn), ox = -m.uz, oz = m.ux, curl = m.curl ?? 0, r = m.on === 'pole' ? m.r! : 0;
    s.grid(r ? 7 : curl ? 5 : 1, curl ? 6 : 1, m, worn, (i, j) => {
      const a = (i - 0.5) * m.w, b = (j - 0.5) * m.h, right = a * c - b * t, up = a * t + b * c;
      // a corner at the foot that came off: the further out, the more it stands away from the wall
      const off = curl ? Math.max(0, (lot < 0.5 ? i : 1 - i) + (1 - j) - 1.25 + curl * 0.35) ** 1.5 * 0.17 * (0.4 + curl) : 0, lean = Math.min(0.8, off * 7), n = Math.hypot(1, lean);
      if (r) { const q = right / r, u = Math.sin(q), o = Math.cos(q), nx = ox * o + m.ux * u, nz = oz * o + m.uz * u, far = r + off * 0.8; return [m.x + (m.lx ?? 0) * up + nx * far, m.y + up, m.z + (m.lz ?? 0) * up + nz * far, nx / n, lean / n, nz / n]; }
      return [m.x + right * m.ux + off * ox, m.y + up + off * 0.35, m.z + right * m.uz + off * oz, ox / n, lean / n, oz / n];
    });
  }
  return s.geometry();
}

type F = Node<'float'>; type V3 = Node<'vec3'>;
export function marksMaterial(picture: Texture, weather: Texture): MeshStandardNodeMaterial {
  const m = new MeshStandardNodeMaterial({ metalness: 0, transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }); m.name = 'marks'; m.forceSinglePass = true; // flat: three would draw all of them twice, backs first
  const at = varying(attribute('_worn', 'vec3') as Node<'vec3'>), age = at.x as unknown as F, lot = at.y as unknown as F, paper = at.z.max(0) as unknown as F, track = at.z.negate().max(0) as unknown as F, t = texture(picture, uv()) as unknown as Node<'vec4'>, p = positionWorld, flat = smoothstep(0.5, 0.7, normalWorldGeometry.y) as unknown as F;
  const spot = mix(vec2(p.x.add(p.z), p.y), p.xz, flat).add(lot.mul(7)) as unknown as Node<'vec2'>, wide = texture(weather, spot.div(2.7)) as unknown as Node<'vec4'>, close = texture(weather, spot.yx.div(0.62)) as unknown as Node<'vec4'>, fine = texture(weather, spot.div(0.19)) as unknown as Node<'vec4'>;
  // paint: the sun bleaches it, and it comes off in patches: most where wheels went, least on a wall under the eaves
  const off = smoothstep(0.56, 0.68, wide.r.mul(0.52).add(close.r.mul(0.32)).add(fine.r.mul(0.2)).add(lot.mul(0.08)).add(track.mul(0.085)).sub(0.02)).mul(age).mul(mix(0.7, 0.85, flat).add(track.mul(0.1))) as unknown as F, c = t.rgb.mul(varying(attribute('_paint', 'vec3') as Node<'vec3'>)) as unknown as V3, gray = vec3(luminance(c));
  const paint = mix(c, mix(c, gray, 0.14).mul(1.06).add(0.012), age) as unknown as V3, left = t.a.mul(float(1).sub(off)) as unknown as F;
  // paper: gray and yellow, the ink washed out, water stains
  const stain = smoothstep(0.45, 0.8, wide.r.mul(0.5).add(close.r.mul(0.5))) as unknown as F, washed = mix(t.rgb, vec3(0.56, 0.53, 0.45), age.mul(0.42).add(lot.mul(age).mul(0.2))).mul(mix(vec3(1), vec3(0.72, 0.64, 0.5), stain.mul(age).mul(0.7))) as unknown as V3;
  m.colorNode = mix(paint, washed, paper).mul(mix(1, 0.68, rained)); m.opacityNode = mix(left, t.a, paper) as unknown as F; m.roughnessNode = float(0.92); return m;
}
/** The picture they are all in. On Low it is half as big to a side. */
export async function marksPicture(tier: Tier): Promise<Texture> {
  const r = await fetch(`${import.meta.env.BASE_URL}assets/buildings/marks.webp`); if (!r.ok) throw new Error(`marks.webp: ${r.status}`);
  const t = new Texture(await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(tier === 'low' ? { resizeWidth: 1024, resizeHeight: 1024, resizeQuality: 'high' as const } : {}) }));
  t.colorSpace = SRGBColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = 16; t.needsUpdate = true; return t;
}
export function createMarks(marks: readonly Mark[], groundAt: (x: number, z: number) => number, picture: Texture, weather: Texture) {
  const starts: number[] = [], shape = marksShape(marks, groundAt, starts), object = new Mesh(shape, marksMaterial(picture, weather)), idx = shape.index!, all = idx.array.slice(); object.name = 'marks'; object.receiveShadow = true; object.renderOrder = 3; object.visible = marks.length > 0;
  const onGlass = marks.flatMap((m, i) => (m.way ? [{ way: m.way, from: starts[i], to: starts[i + 1] ?? all.length, there: true }] : []));
  return { object, /** Paper on a window goes when the glass does. */ keep(whole: (way: string) => boolean) { for (const g of onGlass) { const now = whole(g.way); if (now === g.there) continue; g.there = now; for (let i = g.from; i < g.to; i++) idx.array[i] = now ? all[i] : 0; idx.addUpdateRange(g.from, g.to - g.from); idx.needsUpdate = true; } } };
}
