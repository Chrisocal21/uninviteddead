/** The map on your phone: the round map's own picture, seen from further up, with the places you have found on it. It does not know where you are, or anybody else (`found.ts`). */
import { onMap } from '../hud/rules';
import type { Picture } from '../hud/minimap';
import { CELL, across as cells, has, middle, type Seen } from '../menu/fog';
import { roomFor } from './found';

export type Mark = { id: string; name: string; x: number; y: number; z: number; what: 'home' | 'place' };
/** What it looks at, on the picture (m). */
export type Middle = { u: number; v: number };
export const middleOf = (m: Mark): Middle => onMap(m.x, m.y, m.z);
/** Moved, but never off the land. `edge`: how far that goes from its middle (m). */
export const moved = (m: Middle, du: number, dv: number, edge: number): Middle => ({ u: Math.min(edge, Math.max(-edge, m.u + du)), v: Math.min(edge, Math.max(-edge, m.v + dv)) });
/** The dark over a town you do not know, on the same picture: gone where you have been. `high`: how high the land is there. It reaches a little past the land, and has one pixel for so many metres. */
const PAST = 240, COARSE = 4;
export function darkOver(s: Seen, high: (x: number, z: number) => number): HTMLCanvasElement {
  const make = (n: number) => { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d')!] as const; }, SIDE = cells(s), SPAN = SIDE * CELL + PAST, PX = SPAN / COARSE, [c, g] = make(PX), [dab, d] = make(16), k = PX / SPAN;
  const soft = d.createRadialGradient(8, 8, 2, 8, 8, 8); soft.addColorStop(0, '#000'); soft.addColorStop(1, '#0000'); d.fillStyle = soft; d.fillRect(0, 0, 16, 16);
  g.fillStyle = '#131b1fF0'; g.fillRect(0, 0, PX, PX); g.globalCompositeOperation = 'destination-out'; const r = 34 * k;
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) if (has(s, i, j)) { const x = middle(i, SIDE), z = middle(j, SIDE), { u, v } = onMap(x, high(x, z), z); g.drawImage(dab, (u + SPAN / 2) * k - r, (v + SPAN / 2) * k - r, r * 2, r * 2); }
  return c;
}
const COLORS: Record<Mark['what'], string> = { home: '#e2a04a', place: '#f1ede4' };
export function drawMap(c: HTMLCanvasElement, { pieces, side }: Pick<Picture, 'pieces' | 'side'>, { u, v }: Middle, marks: readonly Mark[], picked: string | null, across: number, dark: HTMLCanvasElement | null = null): void {
  const w = Math.round(c.clientWidth * Math.min(2, devicePixelRatio)), h = Math.round(c.clientHeight * Math.min(2, devicePixelRatio)); if (!w || !h) return;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d', { alpha: false })!, k = w / across, r = w / 46, size = w / 21; g.imageSmoothingQuality = 'high';
  g.fillStyle = '#141b1c'; g.fillRect(0, 0, w, h);
  for (const p of pieces) { const x = (p.u - u) * k + w / 2, y = (p.v - v) * k + h / 2, s = side * k; if (x < w && y < h && x + s > 0 && y + s > 0) g.drawImage(p.image, x, y, s + 0.5, s + 0.5); }
  if (dark) { const span = dark.width * COARSE; g.drawImage(dark, (-span / 2 - u) * k + w / 2, (-span / 2 - v) * k + h / 2, span * k, span * k); }
  g.font = `600 ${size}px "Roboto Condensed", Arial, sans-serif`; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const seen = marks.map((m) => { const at = middleOf(m); return { m, x: (at.u - u) * k + w / 2, y: (at.v - v) * k + h / 2 }; }).filter((q) => q.x > -r && q.y > -r && q.x < w + r && q.y < h + r).sort((a, b) => +(b.m.id === picked) - +(a.m.id === picked) || +(b.m.what === 'home') - +(a.m.what === 'home'));
  const tags = seen.map((q) => { const wide = g.measureText(q.m.name).width, right = q.x + r * 1.7 + wide < w - r; return { x: right ? q.x + r * 1.7 : q.x - r * 1.7 - wide, y: q.y - size * 0.6, w: wide, h: size * 1.2 }; }), room = roomFor(tags);
  for (const q of [...seen].reverse()) { const on = q.m.id === picked; g.fillStyle = COLORS[q.m.what]; g.strokeStyle = '#0b1012'; g.lineWidth = r / 2; g.beginPath(); g.arc(q.x, q.y, on ? r * 1.3 : r, 0, 7); g.stroke(); g.fill(); }
  seen.forEach((q, i) => { if (!room[i]) return; const t = tags[i]; g.strokeStyle = '#0b1012'; g.lineWidth = size / 5; g.strokeText(q.m.name, t.x, q.y); g.fillStyle = q.m.id === picked ? '#fff' : '#e8e2d6'; g.fillText(q.m.name, t.x, q.y); });
}
