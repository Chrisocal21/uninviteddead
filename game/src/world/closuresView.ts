/** Draws the closed roads (`closures.ts` says where) in the town's worn material, and the words on their signs. */
import { BufferAttribute, BufferGeometry, CanvasTexture, Mesh, MeshStandardNodeMaterial, SRGBColorSpace } from 'three/webgpu';
import { mulberry32 } from '../land/util/rng';
import type { Part } from './closures';
import { look, type V } from './fronts';
import type { Kit, Look } from './kit';

const ORANGE = look('plain', 0.62, 0.17, 0.035, 0.6), WHITE = look('plain', 0.62, 0.6, 0.55, 0.6), STEEL = look('plain', 0.22, 0.23, 0.23, 0.5), SACK = look('plain', 0.36, 0.31, 0.22, 0.95), RUBBER = look('plain', 0.03, 0.03, 0.032, 0.8);
/** The words' board: half its width, its bottom and top, and how far it stands out. */
const BOARD = { half: 0.76, low: 0.98, high: 1.5, out: 0.075 };

function barrier(k: Kit, L: number, rnd: () => number) {
  const c = 0.62 + rnd() * 0.16, l: Look = { layer: 'concrete', tint: [c, c * 0.985, c * 0.94] }, h = L / 2, side: [number, number][] = [[0.28, 0], [0.28, 0.12], [0.16, 0.36], [0.085, 0.87]];
  for (let i = 1; i < side.length; i++) { const [a, y] = side[i - 1], [b, t] = side[i]; k.face([[-h, y, a], [h, y, a], [h, t, b], [-h, t, b]], l).face([[h, y, -a], [-h, y, -a], [-h, t, -b], [h, t, -b]], l); }
  k.face([[-h, 0.87, 0.085], [h, 0.87, 0.085], [h, 0.87, -0.085], [-h, 0.87, -0.085]], l);
  const end = [...side.map(([w, y]): V => [h, y, w]).reverse(), ...side.map(([w, y]): V => [h, y, -w])]; k.face([...end].reverse(), l).face(end.map(([x, y, z]): V => [-x, y, z]), l);
}
function board(k: Kit, L: number) {
  const h = L / 2;
  for (const s of [-1, 1]) { k.box(s * h * 0.78, 0, 0, 0.07, 0.07, 0.95, STEEL); k.post(s * h * 0.78, 0, 0, 0.055, 1.5, STEEL); }
  for (const y of [0.42, 0.8, 1.2]) for (const f of [1, -1]) { // three rails, striped on the slant
    const z = f * 0.045, at = (x: number, top: boolean): V => [Math.min(h, Math.max(-h, x + (top ? 0.2 : 0))) * f, y + (top ? 0.2 : 0), z];
    k.box(0, y, 0, L, 0.2, 0.05, WHITE); for (let x = -h - 0.2; x < h; x += 0.4) k.face([...(x < -h ? [] : [at(x, false)]), at(x + 0.2, false), at(x + 0.2, true), at(x, true)], ORANGE);
  }
}
function drum(k: Kit) {
  const n = 12, p = (i: number, y: number, r: number): V => [Math.cos((i / n) * Math.PI * 2) * r, y, -Math.sin((i / n) * Math.PI * 2) * r], bands: [number, number, number, number, Look][] = [[0, 0.07, 0.34, 0.34, RUBBER], [0.07, 0.34, 0.28, 0.27, ORANGE], [0.34, 0.48, 0.27, 0.265, WHITE], [0.48, 0.62, 0.265, 0.26, ORANGE], [0.62, 0.76, 0.26, 0.255, WHITE], [0.76, 0.95, 0.255, 0.23, ORANGE]];
  for (const [y0, y1, r0, r1, l] of bands) for (let i = 0; i < n; i++) k.face([p(i, y0, r0), p(i + 1, y0, r0), p(i + 1, y1, r1), p(i, y1, r1)], l);
  k.face(Array.from({ length: n }, (_, i) => p(i, 0.95, 0.23)), ORANGE).face(Array.from({ length: n }, (_, i) => p(i, 0.07, 0.34)), RUBBER);
}
function bags(k: Kit, rnd: () => number) { for (const [row, y] of [[3, 0], [2, 0.18], [1, 0.36]]) for (let i = 0; i < row; i++) { const x = (i - (row - 1) / 2) * 0.5, z = (rnd() - 0.5) * 0.08; k.box(x, y, z, 0.47, 0.18, 0.62, SACK).box(x, y + 0.03, z, 0.5, 0.11, 0.68, SACK); } }

export function putClosure(k: Kit, p: Part) {
  const rnd = mulberry32(p.seed); k.at(p.x, p.y0 + 0.02, p.z, p.yaw);
  if (p.kind === 'barrier') barrier(k, p.long - 0.04, rnd); else if (p.kind === 'board') board(k, p.long); else if (p.kind === 'drum') drum(k); else bags(k, rnd);
}
/** Every sign in one piece. */
export function closedSigns(parts: readonly Part[]): Mesh {
  const c = document.createElement('canvas'); c.width = 512; c.height = 176; const g = c.getContext('2d')!, rnd = mulberry32(77);
  g.fillStyle = '#cfcabd'; g.fillRect(0, 0, 512, 176); g.strokeStyle = g.fillStyle = '#1b1a18'; g.lineWidth = 7; g.strokeRect(11, 11, 490, 154); g.font = '700 98px "Roboto Condensed", "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ROAD CLOSED', 256, 93, 452);
  for (let i = 0; i < 260; i++) { const x = rnd() * 512, y = rnd() * 176, r = 1 + rnd() * 7; g.fillStyle = `rgba(${rnd() < 0.5 ? '92,66,40' : '70,72,62'},${0.05 + rnd() * 0.22})`; g.beginPath(); g.ellipse(x, y, r, r * (1 + rnd() * 3), 0, 0, 7); g.fill(); } // years of weather
  const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.anisotropy = 8;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const p of parts) if (p.sign) { const co = Math.cos(p.yaw), s = Math.sin(p.yaw), at = pos.length / 3; for (const [x, y, u, v] of [[-1, 0, 0, 0], [1, 0, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) { const a = x * BOARD.half, b = BOARD.out; pos.push(p.x + a * co + b * s, p.y0 + 0.02 + (y ? BOARD.high : BOARD.low), p.z - a * s + b * co); nor.push(s, 0, co); uv.push(u, v); } idx.push(at, at + 1, at + 2, at, at + 2, at + 3); }
  const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); geo.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); geo.setIndex(idx); geo.computeBoundingSphere();
  const m = new Mesh(geo, new MeshStandardNodeMaterial({ map, roughness: 0.75 })); m.name = 'road signs'; m.receiveShadow = true; return m;
}
