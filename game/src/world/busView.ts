/** The school bus that waited at the field with its door open: the frame it is drawn in has its nose to +x and its door on the side of +z (`BUS_` in `zone.ts` has its measures). */
import { shaded, wallFace, type Crew, type V } from './facade';
import { look } from './fronts';
import type { Kit, Look } from './kit';
import { BUS_ } from './zone';
import { flatTire, round } from './zoneView';

type Hole = Parameters<typeof wallFace>[4][number];
const PAINT = look('plain', 0.6, 0.31, 0.035, 0.75), BLACK = look('plain', 0.035, 0.035, 0.037, 0.8), PALE = look('plain', 0.34, 0.36, 0.31, 0.85), FLOOR = look('plain', 0.07, 0.07, 0.068, 0.95), SEAT = look('leather', 0.16, 0.24, 0.2), FOAM = look('plain', 0.42, 0.33, 0.14, 0.95), STEEL = look('plain', 0.3, 0.3, 0.28, 0.6), GRIME = look('plain', 0.11, 0.13, 0.105, 0.35), LAMP = look('plain', 0.5, 0.5, 0.44, 0.3), RED = look('plain', 0.26, 0.04, 0.03, 0.6);
const { floor, back, hood, half, door: [d0, d1], seats } = BUS_, EAVE = 2.42, CROWN = 2.92, SKIRT = 0.42;

export function bus({ shell, trim }: Crew, rnd: () => number) {
  // both long walls; `s` 1: the side with the door
  for (const s of [1, -1] as const) {
    const glass: Hole[] = []; for (let i = 0; i < 9; i++) { const x = back + 0.32 + i * 0.94; if (x + 0.76 > (s > 0 ? d0 - 0.04 : hood - 0.1)) break; glass.push({ from: x, to: x + 0.76, y0: 1.5, y1: 2.24 }); }
    // the wall is made of plain pieces between the holes, so it can be drawn on whichever side it is
    const z = s * half, f = (k: Kit, x0: number, x1: number, y0: number, y1: number, l: Look, o = 0) => { if (x1 - x0 < 0.005) return; const w = z + s * o, q: V[] = [[x0, y0, w], [x1, y0, w], [x1, y1, w], [x0, y1, w]]; k.face(s > 0 ? q : [q[1], q[0], q[3], q[2]], l); }, both = (x0: number, x1: number, y0: number, y1: number) => { f(shell, x0, x1, y0, y1, PAINT); const w = z - s * 0.05, q: V[] = [[x0, Math.max(y0, floor), w], [x1, Math.max(y0, floor), w], [x1, y1, w], [x0, y1, w]]; if (y1 > floor) shell.face(s > 0 ? [q[1], q[0], q[3], q[2]] : q, PALE); };
    const end = s > 0 ? d0 : hood; both(back, end, SKIRT, 1.5); both(back, end, 2.24, EAVE); if (s > 0) { both(d0, hood, 2.3, EAVE); both(d1, hood, SKIRT, 2.3); }
    let x: number = back; for (const h of glass) { both(x, h.from, 1.5, 2.24); x = h.to; } both(x, end, 1.5, 2.24);
    for (const h of glass) { // most stand open or are out; the others have gone green
      for (const y of [h.y0, h.y1]) f(trim, h.from, h.to, y - 0.02, y + 0.02, BLACK, 0.006); for (const u of [h.from, h.to]) f(trim, u - 0.02, u + 0.02, h.y0, h.y1, BLACK, 0.006); const r = rnd(), y0 = r < 0.3 ? null : r < 0.55 ? (h.y0 + h.y1) / 2 : h.y0; if (y0 === null) continue;
      const w = z - s * 0.025, q: V[] = [[h.from, y0, w], [h.to, y0, w], [h.to, h.y1, w], [h.from, h.y1, w]], l = shaded(GRIME, 0.7 + rnd() * 0.7); shell.face(s > 0 ? q : [q[1], q[0], q[3], q[2]], l).face(s > 0 ? [q[1], q[0], q[3], q[2]] : q, shaded(l, 1.4)); f(trim, h.from, h.to, (h.y0 + h.y1) / 2 - 0.015, (h.y0 + h.y1) / 2 + 0.015, BLACK, 0.004);
    }
    for (const y of [0.74, 1.08, 1.38]) shell.beam([back, y, z + s * 0.015], [end, y, z + s * 0.015], 0.03, y > 1 ? 0.05 : 0.09, BLACK);
    for (const [wx, r] of [[-3.05, 0.46], [4.05, 0.44]] as const) { const w = wx > 0 ? 0.95 : half; f(shell, wx - 0.62, wx + 0.62, 0.3, 1.02, BLACK, wx > 0 ? w - half + 0.075 : 0.008); flatTire(shell, wx, 0, s * (w - 0.1), r, 0.26, s); }
  }
  // the roof: a shallow bow from one side to the other, pale inside, with ribs
  const bow = (x: number, r = 0): V[] => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [x, EAVE + Math.sin(a) ** 0.75 * (CROWN - EAVE - r) - (r ? 0.02 : 0), Math.cos(a) * (half + (r ? -0.04 : 0.02))]; }), A = bow(back), B = bow(hood + 0.12), C = bow(back + 0.02, 0.05), D = bow(hood, 0.05);
  const out = (i: number): V => { const a = (i / 8) * Math.PI; return [0, Math.max(0.12, Math.sin(a)), Math.cos(a) * 0.8]; }; for (let i = 0; i < 8; i++) { shell.face([A[i], B[i], B[i + 1], A[i + 1]], shaded(PAINT, 0.94), A[i], [out(i), out(i), out(i + 1), out(i + 1)]).face([C[i + 1], D[i + 1], D[i], C[i]], PALE); }
  shell.face([...B].map((p): V => [p[0], p[1], p[2]]), PAINT).face([...A].reverse(), PAINT); for (let x = back + 1.3; x < hood; x += 1.88) for (let i = 1; i < 7; i++) { const a = bow(x, 0.05)[i], b = bow(x, 0.05)[i + 1]; trim.beam([a[0], a[1] - 0.01, a[2]], [b[0], b[1] - 0.01, b[2]], 0.05, 0.02, shaded(PALE, 0.8), [1, 0, 0]); }
  // both ends: windows front and back, lamps over them, and the board where a name stood
  const end = (x: number, s: 1 | -1, y0: number, holes: [number, number, number, number, Look | null][]) => {
    const f = (k: Kit, z0: number, z1: number, a: number, b: number, l: Look, o = 0) => { const w = x + s * o, q: V[] = [[w, a, z1], [w, a, z0], [w, b, z0], [w, b, z1]]; k.face(s > 0 ? q : [q[1], q[0], q[3], q[2]], l); }, y1 = holes[0][2], y2 = holes[0][3]; f(shell, -half, half, y0, y1, PAINT); f(shell, -half, half, y2, EAVE, PAINT); let z: number = -half; for (const [a, b] of holes) { f(shell, z, a, y1, y2, PAINT); z = b; } f(shell, z, half, y1, y2, PAINT);
    { const w = x - s * 0.05, q: V[] = [[w, floor, -half], [w, floor, half], [w, y1, half], [w, y1, -half]]; shell.face(s > 0 ? q : [q[1], q[0], q[3], q[2]], PALE); }
    for (const [a, b, , , l] of holes) { if (l) { f(shell, a, b, y1, y2, l, -0.02); f(trim, a, b, y1, y2, l, -0.021); } for (const y of [y1, y2]) f(trim, a, b, y - 0.025, y + 0.025, BLACK, 0.008); for (const u of [a, b]) f(trim, u - 0.025, u + 0.025, y1, y2, BLACK, 0.008); }
    for (const u of [-0.95, -0.72, 0.72, 0.95]) f(trim, u - 0.09, u + 0.09, EAVE + 0.04, EAVE + 0.2, Math.abs(u) > 0.8 ? RED : look('plain', 0.4, 0.22, 0.03, 0.5), s > 0 ? 0.135 : 0.02); f(trim, -0.55, 0.55, EAVE + 0.06, EAVE + 0.27, shaded(PAINT, 0.72), s > 0 ? 0.13 : 0.015);
  };
  end(hood, 1, 1.2, [[-1.12, -0.05, 1.56, 2.36, null], [0.05, 1.12, 1.56, 2.36, GRIME]]); end(back, -1, SKIRT, [[-1.02, -0.5, 1.5, 2.2, GRIME], [-0.32, 0.32, 1.3, 2.2, null], [0.5, 1.02, 1.5, 2.2, GRIME]]);
  for (const s of [-1, 1]) { trim.box(back - 0.01, 0.95, s * 1.02, 0.05, 0.3, 0.2, RED); shell.beam([back - 0.02, 0.5, s * 0.36], [back - 0.02, 2.24, s * 0.36], 0.03, 0.03, BLACK, [0, 0, 1]); } shell.box(back - 0.12, 0.42, 0, 0.16, 0.26, 2.44, BLACK);
  // the hood, lower at the front, with fenders beside it, and a grille
  const ring = (x: number, w: number, y: number): V[] => [[x, 0.5, w], [x, y - 0.14, w], [x, y, w - 0.16], [x, y, -w + 0.16], [x, y - 0.14, -w], [x, 0.5, -w]], a = ring(hood, 0.98, 1.6), b = ring(4.95, 0.86, 1.4), c = ring(5.08, 0.78, 1.28); for (const [p, q] of [[a, b], [b, c]] as const) for (let i = 0; i < 5; i++) shell.face([p[i], q[i], q[i + 1], p[i + 1]], shaded(PAINT, i === 2 ? 0.95 : 1)); shell.face(c, PAINT);
  shell.box(5.09, 0.62, 0, 0.03, 0.5, 0.9, BLACK); for (let y = 0.68; y < 1.1; y += 0.09) trim.box(5.115, y, 0, 0.02, 0.035, 0.88, STEEL); for (const s of [-1, 1]) { shell.beam([5.08, 0.92, s * 0.6], [5.14, 0.92, s * 0.6], 0.2, 0.2, s > 0 ? LAMP : BLACK); for (const [x0, y0, x1, y1] of [[3.42, 0.62, 3.6, 0.98], [3.6, 0.98, 4.5, 0.98], [4.5, 0.98, 4.72, 0.62]]) shell.beam([x0, y0, s * 1.02], [x1, y1, s * 1.02], 0.3, 0.05, shaded(PAINT, 0.9)); trim.beam([hood + 0.1, 1.5, s * 1.1], [hood + 0.5, 1.95, s * 1.42], 0.03, 0.03, BLACK).box(hood + 0.5, 1.8, s * 1.42, 0.04, 0.34, 0.2, BLACK); } shell.box(5.2, 0.42, 0, 0.16, 0.26, 2.2, BLACK);
  // inside: the floor, the steps at the door, the wheel, and the seats, some torn open
  shell.box((back + d0) / 2, 0.5, 0, d0 - back, floor - 0.5, 2 * half - 0.06, FLOOR).box((d0 + hood) / 2, 0.5, (0.25 - half) / 2, hood - d0, floor - 0.5, half + 0.22, FLOOR).box((d0 + hood) / 2, 0.2, 0.475, hood - d0 - 0.02, 0.28, 0.45, FLOOR).box((d0 + hood) / 2, -0.02, 0.975, d1 - d0, 0.27, 0.5, FLOOR);
  trim.box(3.1, floor, -0.62, 0.3, 0.85, 1.1, BLACK).beam([3.0, 1.35, -0.62], [2.82, 1.62, -0.62], 0.05, 0.05, BLACK); for (let i = 0; i < 10; i++) { const p = (k: number): V => { const q = (k / 10) * 2 * Math.PI; return [2.82 + Math.sin(q) * 0.13, 1.62 + Math.sin(q) * 0.16, -0.62 + Math.cos(q) * 0.22]; }; trim.beam(p(i), p(i + 1), 0.035, 0.035, BLACK); }
  trim.beam([d0 - 0.05, floor, 0.3], [d0 - 0.05, 2.5, 0.3], 0.035, 0.035, STEEL, [0, 0, 1]);
  for (const u of [...seats, 2.35]) for (const s of [-1, 1]) { if ((u > 1.4 && s > 0) || (u > 2 && s > 0)) continue; const m = u > 2 ? -0.62 : s * 0.84, w = u > 2 ? 0.5 : 0.68, torn = rnd() < 0.28, l = shaded(SEAT, 0.75 + rnd() * 0.5); shell.box(u, floor + 0.28, m, 0.42, 0.16, w, l).beam([u - 0.2, floor + 0.36, m], [u - 0.3, floor + 1 - (torn ? 0.12 : 0), m], w, 0.11, l, [0, 0, 1]); if (torn) trim.box(u + 0.02, floor + 0.435, m, 0.24, 0.02, w * 0.55, FOAM); for (const t of [-1, 1]) trim.box(u, floor, m + t * (w / 2 - 0.05), 0.34, 0.28, 0.03, STEEL); }
  // the door: two leaves folded outward, one hanging lower than it should; and the round red sign that swung out
  for (const [x, turn, drop] of [[d0 + 0.02, 0.1, 0], [d1 - 0.02, -0.16, 0.07]] as const) { const e: V = [x + turn, 0, half + 0.5], p = (t: number, y: number): V => [x + (e[0] - x) * t, y - drop * t, half + 0.5 * t]; for (const [y0, y1, l] of [[0.34, 0.9, PAINT], [0.9, 2.16, GRIME], [2.16, 2.28, PAINT]] as const) { const q = [p(0, y0), p(1, y0), p(1, y1), p(0, y1)]; shell.face(q, l).face([...q].reverse(), l); } for (const t of [0, 1]) trim.beam(p(t, 0.34), p(t, 2.28), 0.04, 0.04, BLACK, [1, 0, 0]); trim.beam(p(0, 0.9), p(1, 0.9), 0.03, 0.04, BLACK); }
  const o = Array.from({ length: 8 }, (_, i): V => { const q = ((i + 0.5) / 8) * 2 * Math.PI; return [2.3 + 0.02, 1.62 + Math.sin(q) * 0.24, -half - 0.3 + Math.cos(q) * 0.24]; }); trim.face(o, RED).face([...o].reverse(), RED).beam([2.3, 1.62, -half], [2.3, 1.62, -half - 0.1], 0.05, 0.05, BLACK);
  round(trim, 1.75, floor, 0.1, 0.09, 0.16, STEEL, 8); trim.box(-1.95, floor, 0.06, 0.34, 0.24, 0.2, look('cloth', 0.1, 0.14, 0.26));
}
