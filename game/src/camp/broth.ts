/** What is in a pot: the soup itself, up to the wall all round, with fat on it and small bubbles where it boils, and cut pieces that swim half under. */
import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, LatheGeometry, Mesh, MeshStandardNodeMaterial, Vector2, type Node } from 'three/webgpu';
import { cameraViewMatrix, clamp, float, length, mix, modelWorldMatrix, mx_noise_float, mx_worley_noise_float, normalize, positionLocal, smoothstep, time, uniform, vec3, vec4 } from 'three/tsl';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** The pot's own wall inside, how high the soup stands in it, and its rim (m). */
export const WALL = 0.1355, FULL = 0.14, RIM = 0.167;
const c = (hex: string, k = 0.42) => { const { r, g, b } = new Color(hex).multiplyScalar(k); return vec3(r, g, b); };
/** The inside of a pot, as black as its outside, with a line where it has boiled. The flames have no shadows, so without this they would light it up right through the iron. */
export const liner = (): Mesh => {
  const m = new MeshStandardNodeMaterial({ roughness: 0.62, metalness: 0.15 }), p = positionLocal, n = mx_noise_float(p.mul(46)); m.colorNode = vec4(mix(mix(c('#171412'), c('#2b2420'), n.mul(0.5).add(0.5)), c('#3a2415'), smoothstep(FULL + 0.012, FULL, p.y.add(n.mul(0.004))).mul(0.75)), 1);
  const g = new LatheGeometry([[0, 0.014], [WALL - 0.012, 0.014], [WALL - 0.002, 0.024], [WALL, FULL], [WALL, RIM - 0.008], [WALL + 0.004, RIM - 0.001], [WALL + 0.0085, RIM + 0.0008]].map(([x, y]) => new Vector2(x, y)).reverse(), 44), mesh = new Mesh(g, m); g.computeVertexNormals(); mesh.receiveShadow = true; return mesh;
};
/** A color as a value and not as fixed numbers. Then all soups share one program on the graphics card: or each new kind stops the game for seconds while its own is made. */
const dye = (hex: string) => { const v = uniform(new Color(hex)); return (k = 0.42) => v.mul(k) as unknown as Node<'vec3'>; };
/** `water`: nothing in it, so no fat on it. `wet`: its color when it is done. `raw`: how much it is still only water, 1 to 0. `boil`: 0 to 1. */
export function soup(wet: string, clear = false, water = false) {
  const w = dye(wet), eyes = uniform(clear ? 58 : 74), fatty = uniform(water ? 0 : clear ? 0.12 : 0.5), ringed = uniform(water ? 0 : clear ? 0.08 : 0.4), raw = uniform(1), boil = uniform(0), char = uniform(0), p = positionLocal, m = new MeshStandardNodeMaterial(), r = length(p.xz).div(WALL), drift = vec3(time.mul(0.012), 0, time.mul(-0.009)), slow = mx_noise_float(p.mul(24).add(drift.mul(3))), quick = mx_noise_float(p.mul(85).add(drift.mul(5)));
  const deep = mix(w(), w(0.2), slow.mul(0.55).add(0.35)), thin = mix(c('#9d977a'), w(), 0.42), body = mix(deep, thin, raw.mul(0.75)), froth = mix(w(), c('#e4d2a8'), 0.45);
  // round eyes of fat, more of them the longer it is on
  const cell = mx_worley_noise_float(p.mul(eyes).add(vec3(drift.x.mul(6), 3, drift.z.mul(6)))), eye = smoothstep(0.34, 0.24, cell).mul(float(1).sub(raw.mul(0.8))).mul(fatty) as Node<'float'>, ring = smoothstep(0.05, 0.0, cell.sub(0.31).abs()).mul(float(1).sub(raw.mul(0.8))).mul(ringed) as Node<'float'>;
  // where it touches the wall it froths, and where it boils it does so in the middle too
  const edge = smoothstep(0.86, 1.0, r.add(quick.mul(0.05))).mul(boil.mul(0.55).add(0.2)) as Node<'float'>, pops = smoothstep(0.13, 0.05, mx_worley_noise_float(p.mul(62).add(vec3(0, time.mul(1.7), 0)))).mul(boil).mul(smoothstep(-0.1, 0.35, slow.add(0.12))) as Node<'float'>;
  let color = mix(body, mix(w(), c('#d9a24e'), 0.55), eye.mul(0.55)); color = mix(color, w(0.16), ring); color = mix(color, froth, clamp(edge.add(pops.mul(0.6)), 0, 1)); color = mix(color, c('#120d0a'), char.mul(0.95)); m.colorNode = vec4(color, 1);
  const wave = (q: Node<'vec3'>) => mx_noise_float(q.mul(52).add(vec3(0, time.mul(1.4), 0))).mul(boil.mul(0.0014).add(0.00025)).add(smoothstep(0.16, 0.02, mx_worley_noise_float(q.mul(62).add(vec3(0, time.mul(1.7), 0)))).mul(boil).mul(0.0022)), h = 0.0012, w0 = wave(p as Node<'vec3'>), n = normalize(vec3(w0.sub(wave(p.add(vec3(h, 0, 0)) as Node<'vec3'>)).div(h), 1, w0.sub(wave(p.add(vec3(0, 0, h)) as Node<'vec3'>)).div(h)));
  m.normalNode = normalize(cameraViewMatrix.mul(vec4(modelWorldMatrix.mul(vec4(n, 0)).xyz, 0)).xyz); m.roughnessNode = clamp(float(0.2).add(edge.mul(0.4)).sub(eye.mul(0.1)).add(char.mul(0.7)), 0.05, 1);
  const g = new CylinderGeometry(WALL, WALL, 0.004, 44, 1), mesh = new Mesh(g, m); mesh.position.y = FULL; mesh.receiveShadow = true;
  return { mesh, material: m, set(done: number, boiling: number, black: number) { raw.value = 1 - done; boil.value = boiling; char.value = black; } };
}
/** One piece cut with a knife: a block with corners off, never the same twice. `s`: half its size (m). */
export function cut(s: number, seed: number, flat: number): BufferGeometry {
  const g = new BoxGeometry(s * 2, s * 2 * flat, s * 1.7, 2, 2, 2).toNonIndexed(), at = g.getAttribute('position'), skew = Math.sin(seed * 7.1) * 0.3;
  for (let i = 0; i < at.count; i++) { let [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)]; const edges = [Math.abs(x) > s * 0.9, Math.abs(y) > s * flat * 0.9, Math.abs(z) > s * 0.8].filter(Boolean).length, k = edges === 3 ? 0.74 : edges === 2 ? 0.88 : 1.02; const j = 0.1 * Math.sin((Math.round(x * 900) * 3.1 + Math.round(y * 900) * 5.7 + Math.round(z * 900) * 7.3 + seed) * 1.3); x *= k + j; y *= k + j; z *= k - j; at.setXYZ(i, x + z * skew, y, z); }
  g.computeVertexNormals(); g.deleteAttribute('uv'); return g;
}
/** A leaf that has gone soft. */
function leaf(s: number, seed: number): BufferGeometry {
  const n = 5, pos: number[] = []; for (let i = 0; i < n; i++) { const [a, b] = [i / n, (i + 1) / n], w = (t: number) => s * 0.62 * Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, t))) ** 0.7, y = (t: number, side: number) => 0.0016 * Math.sin(t * 7 + seed + side * 2), x = (t: number) => (t - 0.5) * s * 2.4; for (const [p, q, r] of [[[a, -1], [b, 1], [a, 1]], [[a, -1], [b, -1], [b, 1]]] as [number, number][][]) for (const [t, e] of [p, q, r]) pos.push(x(t), y(t, e), w(t) * -e); }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
/** `n` of them, their color, how big (m), and what they are. */
export type Bit = { n: number; color: string; size: number; is: 'cut' | 'round' | 'leaf' | 'slice' };
/** They swim, each color one mesh, with most of each under the surface. `at`: whose turn it is, so no two kinds lie on each other. */
export function swimming(all: readonly Bit[], seed: number): Group {
  const g = new Group(), total = all.reduce((s, b) => s + b.n, 0); let k = 0, step = 7; const both = (a: number, b: number): number => (b ? both(b, a % b) : a); while (both(step, total) !== 1) step++; // each has a place of its own
  for (const b of all) {
    const shapes = Array.from({ length: b.n }, () => { const i = (k++ * step + seed) % total, a = i * 2.39996 + seed, d = (WALL - b.size - 0.012) * Math.sqrt((i + 0.6) / total), one = b.is === 'cut' ? cut(b.size, k * 1.7, 0.8) : b.is === 'leaf' ? leaf(b.size, k) : b.is === 'slice' ? new CylinderGeometry(b.size, b.size * 0.94, b.size * 0.62, 14).toNonIndexed().deleteAttribute('uv') : new IcosahedronGeometry(b.size, 2).deleteAttribute('uv').scale(1.15, 0.8, 0.9); if (b.is === 'slice' || b.is === 'round') one.computeVertexNormals();
      const tip = b.is === 'leaf' ? 0.12 : 0.42; return one.rotateY(k * 2.1).rotateX(tip * Math.sin(k * 1.9)).rotateZ(tip * Math.cos(k * 2.7)).translate(d * Math.cos(a), FULL + (b.is === 'leaf' ? 0.0035 : b.size * (b.is === 'slice' ? 0.02 : -0.18)) + 0.0016 * Math.sin(k * 5), d * Math.sin(a)); });
    const m = new MeshStandardNodeMaterial(), dyed = dye(b.color), p = positionLocal, n = mx_noise_float(p.mul(140)), low = smoothstep(FULL + 0.012, FULL + 0.001, p.y) as Node<'float'>; m.colorNode = vec4(mix(mix(dyed(), dyed(0.24), n.mul(0.7).add(0.4)), dyed(0.12), low.mul(0.6)), 1); m.roughness = 0.42; if (b.is === 'leaf') m.side = 2;
    const mesh = new Mesh(mergeGeometries(shapes)!, m); mesh.receiveShadow = true; g.add(mesh);
  }
  return g;
}
