/** The map on your phone: the round map's own picture, seen from further up, with you in the middle and your places on it. */
import { onMap } from '../hud/rules';
import type { Picture } from '../hud/minimap';

export type Mark = { x: number; y: number; z: number; what: 'home' | 'truck' | 'friend' };
const COLORS: Record<Mark['what'], string> = { home: '#e2a04a', truck: '#7fb2d4', friend: '#f1ede4' };
export function drawMap(c: HTMLCanvasElement, { pieces, side }: Pick<Picture, 'pieces' | 'side'>, you: { x: number; y: number; z: number; yaw: number }, marks: Mark[], across: number): void {
  const w = Math.round(c.clientWidth * Math.min(2, devicePixelRatio)), h = Math.round(c.clientHeight * Math.min(2, devicePixelRatio)); if (!w || !h) return;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d', { alpha: false })!, k = w / across, { u, v } = onMap(you.x, you.y, you.z), r = w / 34; g.imageSmoothingQuality = 'high';
  g.fillStyle = '#141b1c'; g.fillRect(0, 0, w, h);
  for (const p of pieces) { const x = (p.u - u) * k + w / 2, y = (p.v - v) * k + h / 2, s = side * k; if (x < w && y < h && x + s > 0 && y + s > 0) g.drawImage(p.image, x, y, s + 0.5, s + 0.5); }
  g.lineWidth = r / 3; g.strokeStyle = '#0b1012';
  for (const m of marks) { const at = onMap(m.x, m.y, m.z), x = Math.min(w - r * 1.5, Math.max(r * 1.5, (at.u - u) * k + w / 2)), y = Math.min(h - r * 1.5, Math.max(r * 1.5, (at.v - v) * k + h / 2)); g.fillStyle = COLORS[m.what]; g.beginPath(); g.arc(x, y, r * 0.8, 0, 7); g.fill(); g.stroke(); }
  g.save(); g.translate(w / 2, h / 2); g.rotate(-you.yaw); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -r * 1.6); g.lineTo(r * 1.1, r * 1.2); g.lineTo(0, r * 0.6); g.lineTo(-r * 1.1, r * 1.2); g.closePath(); g.fill(); g.stroke(); g.restore();
}
