/** What an axe leaves standing: a foot that spreads into the roots, furrowed bark, and a sloping cut with the rings of the tree in it. Made once, then drawn as often as there are stumps. */
import { BufferGeometry, CanvasTexture, Float32BufferAttribute, MeshStandardNodeMaterial, RepeatWrapping, SRGBColorSpace } from 'three/webgpu';

const ROUND = 20, UP = [0.2, 0.4, 0.5, 0.68, 1], OUT = [0.34, 0.68, 1];
/** Always the same numbers, so every stump and every visit looks alike. */
const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/** The cut is not level: it slopes, and the chips leave it rough. `r`: 0 in the middle, 1 at the bark. In meters. */
const cut = (a: number, r: number) => r * (0.035 * Math.sin(a) + 0.009 * Math.sin(a * 5 + 1.3) + 0.006 * Math.sin(a * 11));
/** Out from the middle, against the tree's own radius. `v`: 0 at the bottom, 1 at the cut. */
const wide = (a: number, v: number) => { const foot = Math.min(1, (1 - v) / 0.6) ** 2.6; /* the ground comes to about 0.4 */ return 0.95 + 0.03 * Math.sin(a * 7 + v * 2) + foot * (0.3 + 0.2 * Math.max(0, Math.sin(a * 4 + 0.6)) ** 2); };

function shape(points: number[], uvs: number[], index: number[]) {
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(points, 3)); g.setAttribute('uv', new Float32BufferAttribute(uvs, 2)); g.setIndex(index); g.computeVertexNormals(); return g;
}
/** `high`: how much of it there is, part of that in the ground (m). It stands on y = 0, one meter in radius. */
export function stumpShapes(high: number) {
  const p: number[] = [], uv: number[] = [], ix: number[] = [], row = ROUND + 1;
  for (const v of UP) for (let i = 0; i <= ROUND; i++) { const a = (i / ROUND) * Math.PI * 2, r = wide(a, v); p.push(Math.cos(a) * r, v * high + (v === 1 ? cut(a, 1) : 0), Math.sin(a) * r); uv.push((i / ROUND) * 2, v * 0.8); }
  for (let j = 0; j < UP.length - 1; j++) for (let i = 0; i < ROUND; i++) { const a = j * row + i, b = a + row; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const q = [0, high, 0], quv = [0.5, 0.5], qx: number[] = [];
  for (const r of OUT) for (let i = 0; i < ROUND; i++) { const a = (i / ROUND) * Math.PI * 2, w = r * wide(a, 1); q.push(Math.cos(a) * w, high + cut(a, r), Math.sin(a) * w); quv.push(0.5 + Math.cos(a) * r * 0.49, 0.5 + Math.sin(a) * r * 0.49); }
  for (let i = 0; i < ROUND; i++) { const n = (i + 1) % ROUND; qx.push(0, 1 + n, 1 + i); for (let j = 0; j < OUT.length - 1; j++) { const a = 1 + j * ROUND, b = a + ROUND; qx.push(a + i, a + n, b + i, a + n, b + n, b + i); } }
  return { bark: shape(p, uv, ix), wood: shape(q, quv, qx) };
}

const paint = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; draw(canvas.getContext('2d')!);
  const map = new CanvasTexture(canvas); map.colorSpace = SRGBColorSpace; map.anisotropy = 4; return map;
};
/** Plates of bark with dark furrows between them, the same on both sides so it goes round. */
const barks = () => paint(256, 256, (c) => {
  const rnd = dice(41); c.fillStyle = '#5a483a'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { const g = 60 + rnd() * 62; c.fillStyle = `rgba(${g + 22},${g + 4},${g - 12},0.35)`; const x = rnd() * 256, y = rnd() * 256, h = 8 + rnd() * 34; for (const o of [0, -256]) c.fillRect(x + o, y, 1 + rnd() * 5, h); }
  for (let i = 0; i < 26; i++) { // the furrows wander up it
    let x = (i / 26) * 256 + rnd() * 6; const wide_ = 1.5 + rnd() * 3.5; c.strokeStyle = `rgba(24,17,12,${0.55 + rnd() * 0.35})`; c.lineWidth = wide_;
    const line: [number, number][] = []; for (let y = -8; y <= 264; y += 12) { x += (rnd() - 0.5) * 7; line.push([x, y]); }
    for (const o of [-256, 0, 256]) { c.beginPath(); line.forEach(([a, b], k) => (k ? c.lineTo(a + o, b) : c.moveTo(a + o, b))); c.stroke(); }
  }
  for (let i = 0; i < 70; i++) { c.strokeStyle = 'rgba(22,15,10,0.5)'; c.lineWidth = 1 + rnd() * 1.5; const x = rnd() * 256, y = rnd() * 256; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6 + rnd() * 12, y + (rnd() - 0.5) * 8); c.stroke(); }
});
/** Fresh wood: rings, darker towards the heart, a few cracks, and the marks of the blade across it. */
const rings = () => paint(256, 256, (c) => {
  const rnd = dice(97), R = 126; c.fillStyle = '#3b2c20'; c.fillRect(0, 0, 256, 256);
  const g = c.createRadialGradient(128, 128, 4, 128, 128, R); g.addColorStop(0, '#8d5f3a'); g.addColorStop(0.5, '#a97a4c'); g.addColorStop(0.72, '#c39a68'); g.addColorStop(0.93, '#d0ab7a'); g.addColorStop(0.95, '#4a3728'); g.addColorStop(1, '#3b2c20');
  c.fillStyle = g; c.beginPath(); c.arc(128, 128, R, 0, Math.PI * 2); c.fill();
  const [a1, a2] = [rnd() * 6, rnd() * 6];
  for (let r = 5; r < R * 0.93; r += 2.4 + rnd() * 3.4) { c.strokeStyle = `rgba(86,52,28,${0.22 + rnd() * 0.35})`; c.lineWidth = 0.7 + rnd() * 1.1; c.beginPath(); for (let k = 0; k <= 60; k++) { const a = (k / 60) * Math.PI * 2, w = r * (1 + 0.035 * Math.sin(a * 2 + a1) + 0.02 * Math.sin(a * 5 + a2)); c.lineTo(128 + Math.cos(a) * w, 128 + Math.sin(a) * w); } c.stroke(); }
  for (let i = 0; i < 5; i++) { const a = rnd() * 7, far = 40 + rnd() * 60; c.strokeStyle = 'rgba(40,24,14,0.7)'; c.lineWidth = 1 + rnd(); c.beginPath(); c.moveTo(128 + Math.cos(a) * 6, 128 + Math.sin(a) * 6); c.lineTo(128 + Math.cos(a + 0.06) * far, 128 + Math.sin(a + 0.06) * far); c.stroke(); }
  c.save(); c.beginPath(); c.arc(128, 128, R * 0.93, 0, Math.PI * 2); c.clip();
  for (let i = 0; i < 16; i++) { const y = rnd() * 256; c.fillStyle = i % 2 ? 'rgba(236,206,160,0.16)' : 'rgba(70,42,22,0.13)'; c.beginPath(); c.moveTo(0, y); c.lineTo(256, y + 26 * (rnd() - 0.5)); c.lineTo(256, y + 8 + rnd() * 16); c.lineTo(0, y + 5 + rnd() * 12); c.fill(); }
  c.fillStyle = 'rgba(238,212,170,0.55)'; for (let i = 0; i < 34; i++) c.fillRect(30 + i * 5.8, 176 + rnd() * 5, 1.5 + rnd() * 2, 4 + rnd() * 9); // where the last of it tore
  c.restore();
});
export function stumpSkins() {
  if (typeof document === 'undefined') return { bark: new MeshStandardNodeMaterial(), wood: new MeshStandardNodeMaterial() }; // the tests have nothing to paint on
  const map = barks(); map.wrapS = map.wrapT = RepeatWrapping;
  return { bark: new MeshStandardNodeMaterial({ map, roughness: 1 }), wood: new MeshStandardNodeMaterial({ map: rings(), roughness: 0.92 }) };
}
