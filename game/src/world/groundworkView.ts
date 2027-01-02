/** Draws the groundwork (`groundwork.ts`): plain gray blocks, stakes round the lots, the railcar bridge, and the numbers of the test version. No detail on purpose: this shows where things go. */
import { look } from '../build/skins';
import type { Pt } from '../land/valley/types';
import type { V } from './kit';
import type { Crew } from './facade';
import { BLOCK_DOOR, OVER, OVER_LONG, PLUS, WALK, footOf, legsOf, overAt, overHigh, shown, signsOf, walkOf, type Block, type Lay } from './groundwork';
import { letters, longOf } from './letters';
import { grocery } from './westView';

type Land = (x: number, z: number) => number;
const WALL = look('plain', 0.46, 0.46, 0.45), ROOF = look('plain', 0.33, 0.33, 0.34), HOLE = look('plain', 0.12, 0.12, 0.13), PLATE = look('plain', 0.85, 0.84, 0.78), INK = look('plain', 0.02, 0.02, 0.02), POLE = look('wood', 0.6, 0.55, 0.48), TIP = look('plain', 0.85, 0.3, 0.05), STEEL = look('plain', 0.24, 0.17, 0.13), POURED = look('concrete', 0.8), GREEN = look('plain', 0.03, 0.36, 0.1);

function block(k: Crew['shell'], b: Block, at: Land) {
  const { y, low } = footOf(b, at), d = low - y, h = b.high, w = b.long / 2, e = b.wide / 2; k.at(b.x, y, b.z, b.yaw);
  if (b.roof === 'round') {
    const n = b.long > 4 ? 20 : 10, p = (i: number, v: number): V => [Math.cos((-i / n) * Math.PI * 2) * w, v, Math.sin((-i / n) * Math.PI * 2) * w];
    for (let i = 0; i < n; i++) k.face([p(i, d), p(i + 1, d), p(i + 1, h), p(i, h)], WALL).face([p(i, h), p(i + 1, h), [0, h, 0]], ROOF); return;
  }
  const rise = b.roof === 'gable' ? Math.min(3, b.wide * 0.12 + 1) : b.roof === 'shed' ? Math.min(2.5, b.wide * 0.12) : 0, back = h + (b.roof === 'shed' ? rise : 0);
  k.face([[-w, d, e], [w, d, e], [w, h, e], [-w, h, e]], WALL).face([[w, d, -e], [-w, d, -e], [-w, back, -e], [w, back, -e]], WALL);
  k.face([[w, d, e], [w, d, -e], [w, back, -e], [w, h, e]], WALL).face([[-w, d, -e], [-w, d, e], [-w, h, e], [-w, back, -e]], WALL);
  if (b.roof === 'gable') { // its ridge runs along the front
    const t = h + rise; k.face([[w, h, e], [w, h, -e], [w, t, 0]], WALL).face([[-w, h, -e], [-w, h, e], [-w, t, 0]], WALL).face([[-w, h, e], [w, h, e], [w, t, 0], [-w, t, 0]], ROOF).face([[w, h, -e], [-w, h, -e], [-w, t, 0], [w, t, 0]], ROOF);
  } else k.face([[-w, h, e], [w, h, e], [w, back, -e], [-w, back, -e]], ROOF);
  if (b.door) k.face([[-BLOCK_DOOR.half, 0, e + 0.03], [BLOCK_DOOR.half, 0, e + 0.03], [BLOCK_DOOR.half, BLOCK_DOOR.high, e + 0.03], [-BLOCK_DOOR.half, BLOCK_DOOR.high, e + 0.03]], HOLE);
}
/** A sign you can read from both sides. */
function sign(k: Crew['shell'], text: string, x: number, z: number, yaw: number, at: Land) {
  const w = (longOf(text) * 0.3) / 2 + 0.1; k.at(x, at(x, z), z, yaw).post(0, -0.3, 0, 0.07, 1.95, POLE).box(0, 1.2, 0.05, w * 2, 0.46, 0.03, PLATE); letters(k, text, 0, 1.28, 0.3, 0.068, INK);
  k.at(x, at(x, z), z, yaw + Math.PI).box(0, 1.2, 0.05, w * 2, 0.46, 0.03, PLATE); letters(k, text, 0, 1.28, 0.3, 0.068, INK);
}
/** Low stakes at the corners of a lot and every 20 m along its edge. */
function stakes(pairAt: (x: number, z: number) => Crew, l: Lay, at: Land) {
  l.round.forEach((a, i) => { const b = l.round[(i + 1) % l.round.length], d = Math.hypot(b.x - a.x, b.z - a.z); if (d < 3) return; const n = Math.max(1, Math.round(d / 20)); for (let j = 0; j < n; j++) { const x = a.x + ((b.x - a.x) * j) / n, z = a.z + ((b.z - a.z) * j) / n; pairAt(x, z).shell.at(x, at(x, z), z).post(0, -0.3, 0, 0.06, 0.8, POLE).post(0, 0.5, 0, 0.065, 0.1, TIP); } });
}
function bridge(pairAt: (x: number, z: number) => Crew, at: Land) {
  const y = overHigh(at), { half, thick, wood, car } = OVER, yaw = Math.atan2(-(OVER.b.z - OVER.a.z), OVER.b.x - OVER.a.x), piece = (u0: number, u1: number, iron: boolean) => { const p = overAt((u0 + u1) / 2), k = pairAt(p.x, p.z).shell, s = (u1 - u0) / 2; k.at(p.x, y((u0 + u1) / 2), p.z, yaw).box(0, -0.12, 0, s * 2, 0.12, half * 2, POLE); for (const v of [-1, 1]) k.box(0, -thick, v * (half - 0.25), s * 2, thick - 0.12, 0.3, iron ? STEEL : POLE); };
  for (let u = 0; u < wood - 0.1; u += OVER.bent) piece(u, Math.min(wood, u + OVER.bent), false);
  for (let u = wood; u < OVER_LONG - 0.1; u += car) piece(u + 0.05, Math.min(OVER_LONG, u + car), true);
  for (const g of legsOf()) { const p = overAt(g.u), k = pairAt(p.x, p.z).shell, low = Math.min(at(p.x, p.z), at(overAt(g.u, half).x, overAt(g.u, half).z), at(overAt(g.u, -half).x, overAt(g.u, -half).z)) - 1, top = y(g.u) - thick; k.at(p.x, 0, p.z, yaw); if (!g.wood) k.box(0, low, 0, 1.2, top - low, half * 2, POURED); else { for (const v of [-1, 0, 1]) k.post(0, low, v * (half - 0.3), 0.3, top - low - 0.3, POLE); k.box(0, top - 0.3, 0, 0.3, 0.3, half * 2, POLE); } }
}
/** The walk on top of the dam, level from rock to rock, with a low wall on both sides. */
function crest(pairAt: (x: number, z: number) => Crew) {
  const { high, deep, half, wall, rail } = WALK, all = walkOf();
  const body = (p: readonly Pt[], top: number) => { const k = pairAt(p[0].x, p[0].z).shell, low = (q: Pt): V => [q.x, high - deep, q.z], up = (q: Pt): V => [q.x, top, q.z], [b0, b1, a1, a0] = p; k.at(0, 0, 0).face([b0, b1, a1, a0].map(up), POURED).face([low(b0), low(b1), up(b1), up(b0)], POURED).face([low(a1), low(a0), up(a0), up(a1)], POURED).face([low(a0), low(b0), up(b0), up(a0)], POURED).face([low(b1), low(a1), up(a1), up(b1)], POURED); };
  for (const p of all) body(p, high); for (const p of [...walkOf(-half, wall - half), ...walkOf(half - wall)]) body(p, high + rail);
}

/** The board of the green plus: no name on it, the same from both sides. */
function plus(k: Crew['shell'], at: Land) {
  const { x, z, yaw, half: h, low } = PLUS, y = at(x, z); k.at(x, y, z, yaw).post(0, -0.3, 0, 0.12, low + 0.35, STEEL).box(0, low, 0, h * 2, h * 2, 0.1, PLATE);
  for (const t of [0, Math.PI]) k.at(x, y, z, yaw + t).box(0, low + h * 0.38, 0.055, h * 0.44, h * 1.24, 0.03, GREEN).box(0, low + h * 0.78, 0.055, h * 1.24, h * 0.44, 0.034, GREEN);
}

export function raiseGroundwork(blocks: readonly Block[], lays: readonly Lay[], pairAt: (x: number, z: number) => Crew, at: Land) {
  for (const b of blocks) if (b.n === 30) grocery(pairAt(b.x, b.z), b, at); else block(pairAt(b.x, b.z).shell, b, at);
  for (const l of lays) if (l.marked) stakes(pairAt, l, at);
  bridge(pairAt, at); crest(pairAt); plus(pairAt(PLUS.x, PLUS.z).shell, at);
  if (shown.numbers) for (const s of signsOf()) sign(pairAt(s.x, s.z).shell, s.text, s.x, s.z, s.yaw, at);
}
