/** What stands in a room and is neither a shop fitting (`fittings.ts`) nor a file of its own (`furniture.ts`): workbenches, booths, crates, bar stools. Drawn like the fittings: its back at z = 0, its front at +z. */
import { look } from '../build/skins';
import { quad, shaded } from './facade';
import { STEEL, disc, fronts, lathe, panels, rear, solid, type C } from './fittings';
import { fillShelf, lid, tube } from './goods';
import type { What } from './inside';

const WOOD = look('wood', 1.35, 1.15, 0.9), PALE = look('wood', 1.9, 1.6, 1.2), DARK = look('wood', 0.5, 0.44, 0.38), CHROME = look('plain', 0.52, 0.52, 0.5, 0.22), BLACK = look('plain', 0.04, 0.04, 0.041, 0.5), ENAMEL = look('plain', 0.76, 0.73, 0.64, 0.42), PAPER = look('plain', 0.8, 0.78, 0.7, 0.85);
const HIDES = [look('leather', 0.46, 0.07, 0.055, 0.45), look('leather', 0.1, 0.3, 0.29, 0.45), look('leather', 0.4, 0.24, 0.1, 0.5)];

export const STANDS: Partial<Record<What, (c: C) => void>> = {
  bench({ S, D, L, P, H, rnd, b }) {
    if (H < 0.6) { // to sit on
      const n = Math.max(2, Math.round(L / 1.3)), hide = b.spot || L > 2.1 ? HIDES[1] : HIDES[2]; solid(S, 0, L, H - 0.1, H - 0.015, 0, P, hide); solid(S, 0.02, L - 0.02, H - 0.125, H - 0.1, 0.02, P - 0.02, DARK); for (let i = 1; i < Math.round(L / 0.6); i++) solid(D, (i * L) / Math.round(L / 0.6) - 0.004, (i * L) / Math.round(L / 0.6) + 0.004, H - 0.02, H - 0.012, 0.01, P - 0.01, shaded(hide, 0.5));
      for (let i = 0; i < n; i++) { const x = 0.12 + (i * (L - 0.28)) / (n - 1); for (const z of [0.04, P - 0.075]) solid(S, x, x + 0.035, 0, H - 0.12, z, z + 0.035, STEEL); solid(D, x, x + 0.035, 0.12, 0.145, 0.05, P - 0.05, STEEL); } return;
    }
    const n = 3, w = P / n, m = Math.max(2, Math.round(L / 1.8)); for (let i = 0; i < n; i++) solid(S, 0, L, H - 0.055, H - (i % 2 ? 0.004 : 0), i * w + 0.002, (i + 1) * w - 0.002, shaded(PALE, 0.72 + rnd() * 0.25)); solid(S, 0.04, L - 0.04, H - 0.17, H - 0.055, P - 0.07, P - 0.03, WOOD); solid(S, 0, L, H, H + 0.14, 0, 0.024, WOOD); solid(S, 0.05, L - 0.05, 0.2, 0.225, 0.04, P - 0.06, WOOD);
    for (let i = 0; i < m; i++) { const x = 0.04 + (i * (L - 0.17)) / (m - 1); for (const z of [0.03, P - 0.12]) solid(S, x, x + 0.09, 0, H - 0.055, z, z + 0.09, WOOD); if (i) fillShelf(D, 'hardware', 0.16 + ((i - 1) * (L - 0.17)) / (m - 1), x - 0.03, 0.226, 0.1, P - 0.14, 0.42, rnd, 0.3); }
    for (let i = 0; i < L * 0.7; i++) { const x = 0.2 + rnd() * (L - 0.4), z = 0.1 + rnd() * (P - 0.3); if (rnd() < 0.5) solid(D, x, x + 0.12 + rnd() * 0.25, H, H + 0.02 + rnd() * 0.03, z, z + 0.05 + rnd() * 0.06, PALE); else { const r = 0.03 + rnd() * 0.02, h = 0.06 + rnd() * 0.05; tube(D, x, H, z, r, r, h, look('tin', 1.3)); lid(D, x, H + h, z, r, BLACK); } }
  },
  crate({ S, D, L, P, H, rnd }) {
    const l = shaded(look('wood', 1.7, 1.42, 1.02), 0.85 + rnd() * 0.25), n = Math.max(2, Math.round(H / 0.16)), h = H / n, e = 0.06; solid(S, e, L - e, 0.02, H - 0.02, e, P - e, DARK);
    for (let i = 0; i < n; i++) { const y0 = i * h + 0.006, y1 = (i + 1) * h - 0.006, t = shaded(l, 0.8 + rnd() * 0.3); quad(S, 0, L, y0, y1, P - 0.02, t); rear(S, 0, L, y0, y1, 0.02, t); S.face([[0.02, y0, 0], [0.02, y0, P], [0.02, y1, P], [0.02, y1, 0]], t).face([[L - 0.02, y0, P], [L - 0.02, y0, 0], [L - 0.02, y1, 0], [L - 0.02, y1, P]], t); }
    const m = Math.max(3, Math.round(P / 0.16)); for (let i = 0; i < m; i++) solid(S, 0, L, H - 0.02, H, (i * P) / m + 0.004, ((i + 1) * P) / m - 0.004, shaded(l, 0.85 + rnd() * 0.25)); for (const x of [0, L - 0.075]) { solid(D, x, x + 0.075, 0, H - 0.02, P - 0.02, P, l); solid(D, x, x + 0.075, 0, H - 0.02, 0, 0.02, l); } for (const z of [0.02, P - 0.095]) for (const x of [0, L - 0.02]) solid(D, x, x + 0.02, 0, H - 0.02, z, z + 0.075, l);
  },
  /** A booth: buttoned seat and back. */
  sofa({ S, D, L, P, H, b }) {
    const l = HIDES[b.y1 > 1.07 ? 2 : 0], n = Math.max(2, Math.round(L / 0.19)), w = L / n, z0 = 0.05, deep = Math.min(0.13, P * 0.24); solid(S, 0, L, 0, 0.3, z0, P - 0.06, look('panel', 0.7)); solid(S, 0, L, 0.3, 0.44, z0 + 0.03, P, l); solid(S, 0, L, 0.1, H - 0.02, 0, z0, look('panel', 1)); solid(S, -0.01, L + 0.01, H - 0.03, H, -0.01, deep + 0.03, CHROME);
    for (let i = 0; i < n; i++) { const a = i * w, c = a + w / 2, e = a + w, f = shaded(l, 0.8); S.face([[a, 0.44, deep - 0.02], [c, 0.44, deep + 0.05], [c, H - 0.03, deep + 0.012], [a, H - 0.03, deep - 0.03]], l).face([[c, 0.44, deep + 0.05], [e, 0.44, deep - 0.02], [e, H - 0.03, deep - 0.03], [c, H - 0.03, deep + 0.012]], f); }
    for (const x of [0, L]) S.face(x ? [[x, 0.3, deep + 0.03], [x, 0.3, 0], [x, H - 0.03, 0], [x, H - 0.03, deep]] : [[0, 0.3, 0], [0, 0.3, deep + 0.03], [0, H - 0.03, deep], [0, H - 0.03, 0]], l); solid(D, 0, L, 0.285, 0.305, P - 0.012, P + 0.004, CHROME);
  },
  stool({ S, D, L, H }) { const m = L / 2, r = L * 0.48; tube(S, m, 0, m, r * 0.85, r * 0.7, 0.025, CHROME); lid(S, m, 0.025, m, r * 0.7, CHROME); tube(S, m, 0.02, m, 0.03, 0.03, H - 0.1, CHROME); tube(S, m, H - 0.095, m, r * 0.94, r, 0.035, CHROME); tube(S, m, H - 0.06, m, r, r * 0.92, 0.055, HIDES[0]); lid(S, m, H - 0.005, m, r * 0.92, HIDES[0]); lathe(D, 0.26, m, [[m - r * 0.8, 0.012], [m + r * 0.8, 0.012]], CHROME, 6); },
  /** A cook's range: black tops, six burners, two ovens. */
  stove({ S, D, L, P, H }) {
    const n = Math.max(1, Math.round(L / 0.5)), w = L / n; S.slab(0, L, 0.1, H - 0.03, 0, P - 0.03, look('plain', 0.36, 0.36, 0.34, 0.35)); solid(S, 0.03, L - 0.03, 0, 0.1, 0.05, P - 0.08, BLACK); solid(S, 0, L, H - 0.03, H, 0, P, BLACK); solid(S, 0, L, H, H + 0.32, 0, 0.03, look('plain', 0.42, 0.42, 0.4, 0.3)); solid(S, 0, L, H + 0.3, H + 0.32, 0, 0.2, look('plain', 0.42, 0.42, 0.4, 0.3));
    for (let i = 0; i < n; i++) { const m = (i + 0.5) * w; for (const z of [P * 0.32, P * 0.74]) { lid(D, m, H + 0.004, z, 0.1, look('plain', 0.12, 0.1, 0.09, 0.6), 12); for (const a of [0, 1]) solid(D, m - (a ? 0.012 : 0.11), m + (a ? 0.012 : 0.11), H + 0.006, H + 0.024, z - (a ? 0.11 : 0.012), z + (a ? 0.11 : 0.012), BLACK); } solid(D, i * w + 0.02, (i + 1) * w - 0.02, 0.2, H - 0.2, P - 0.03, P - 0.005, look('plain', 0.4, 0.4, 0.38, 0.32)); solid(D, i * w + 0.06, (i + 1) * w - 0.06, H - 0.26, H - 0.235, P - 0.005, P + 0.035, CHROME); for (const q of [0.3, 0.7]) disc(D, (i + q) * w, H - 0.1, P - 0.02, 0.026, BLACK, 10); }
  },
  /** Where you were told to lie down, with the paper still on it. */
  bed({ S, D, L, P, H }) {
    const along = P > L, long = Math.max(L, P), wide = Math.min(L, P), l = HIDES[1], box = (k: typeof S, a: number, c: number, y0: number, y1: number, u: number, v: number, q: typeof l) => (along ? solid(k, u, v, y0, y1, a, c, q) : solid(k, a, c, y0, y1, u, v, q)); box(S, 0, long, H - 0.1, H, 0, wide, l); box(S, 0.03, long - 0.03, H - 0.14, H - 0.1, 0.03, wide - 0.03, STEEL); for (const a of [0.12, long - 0.16]) { for (const u of [0.05, wide - 0.09]) box(S, a, a + 0.04, 0, H - 0.14, u, u + 0.04, STEEL); box(D, a, a + 0.04, 0.16, 0.19, 0.08, wide - 0.08, STEEL); }
    box(S, 0.3, long - 0.3, H * 0.22, H - 0.16, 0.08, wide - 0.08, look('panel', 1.1)); box(S, 0, 0.36, H, H + 0.07, 0.06, wide - 0.06, l); box(D, 0.3, long + 0.004, H + 0.001, H + 0.006, wide * 0.18, wide * 0.8, PAPER);
  },
  tools({ S, D, L, P, H, rnd }) { const red = look('plain', 0.42, 0.075, 0.055, 0.4); for (const x of [0.04, L - 0.09]) for (const z of [0.05, P - 0.12]) lathe(D, 0.05, z + 0.03, [[x, 0.001], [x + 0.005, 0.05], [x + 0.04, 0.05], [x + 0.045, 0.001]], BLACK, 10); S.slab(0, L, 0.1, H - 0.02, 0, P - 0.02, red); rear(S, 0, L, 0.1, H - 0.02, 0, red); solid(S, -0.01, L + 0.01, H - 0.02, H, -0.005, P, BLACK); fronts(D, 0.02, L - 0.02, 0.12, H * 0.5, 1, 3, P - 0.02, red, rnd, CHROME, 0.25); fronts(D, 0.02, L - 0.02, H * 0.5, H - 0.04, 2, 4, P - 0.02, red, rnd, CHROME, 0.2); },
  /** Cupboards under a steel top. */
  counter({ S, D, L, P, H, rnd }) { const l = look('plain', 0.44, 0.44, 0.42, 0.3); S.slab(0, L, 0, 0.09, 0, P - 0.06, BLACK).slab(0, L, 0.09, H - 0.04, 0, P - 0.02, ENAMEL); solid(S, -0.005, L + 0.005, H - 0.04, H, 0, P + 0.015, l); solid(S, 0, L, H, H + 0.12, 0, 0.018, l); fronts(D, 0.02, L - 0.02, 0.11, H - 0.06, Math.max(1, Math.round(L / 0.55)), 1, P - 0.02, ENAMEL, rnd, STEEL, 0.15); },
  table({ S, L, P, H }) { solid(S, 0, L, H - 0.035, H, 0, P, WOOD); solid(S, 0.05, L - 0.05, H - 0.12, H - 0.035, 0.05, P - 0.05, DARK); for (const x of [0.04, L - 0.1]) for (const z of [0.04, P - 0.1]) solid(S, x, x + 0.06, 0, H - 0.035, z, z + 0.06, WOOD); },
};
/** Anything that has no drawing of its own yet: a plain painted cabinet as big as its place. */
export function cabinet({ S, D, L, P, H, rnd }: C) { const l = look('boards', 0.72, 0.68, 0.58); S.slab(0, L, 0, H - 0.03, 0, P - 0.02, l); solid(S, -0.01, L + 0.01, H - 0.03, H, 0, P, WOOD); panels(D, 0, L, 0.08, H - 0.06, P - 0.02, l); fronts(D, 0.02, L - 0.02, 0.08, H - 0.06, Math.max(1, Math.round(L / 0.6)), 1, P - 0.02, l, rnd); }
