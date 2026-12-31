/**
 * The bridges: old concrete, as worn as the rest of the town. What you stand on and bump into is in `solid.ts`; the rails and piers here are where it says they are.
 */
import { mulberry32 } from '../land/util/rng';
import { DECK_TOP, HIGHWAY_LANE } from '../land/valley/types';
import type { Kit, Look, V } from './kit';
import { archOver } from './archView';
import { RAIL, RAIL_THICK, piers, type Deck } from './solid';
import type { Bridge } from './square';

const CEMENT: Look = { layer: 'concrete', tint: [0.86, 0.84, 0.78] }, OLD: Look = { layer: 'concrete', tint: [0.66, 0.65, 0.6] }, DARK: Look = { layer: 'concrete', tint: [0.42, 0.42, 0.4] };
const TAR: Look = { layer: 'plain', tint: [0.05, 0.05, 0.055], rough: 0.7 }, YELLOW: V = [0.62, 0.45, 0.13], WHITE: V = [0.66, 0.66, 0.62];
/** Between two posts of the rail, how many bars are in that, and how long a slab of the road is (m). */
const BAY = 2.6, BARS = 6, SLAB = 7;
const HIGH = RAIL - DECK_TOP;

/** Drawn in the kit of the square it stands in. */
export function bridge(k: Kit, b: Bridge, deck: Deck, groundAt: (x: number, z: number) => number) {
  const L = deck.length, H = deck.half, rnd = mulberry32(Math.round(Math.abs(b.a.x * 7 + b.a.z * 13)) + 5), some = (a: number, z: number) => a + rnd() * (z - a);
  k.at(b.a.x, b.a.y + DECK_TOP, b.a.z, Math.atan2(-deck.uz, deck.ux), (b.b.y - b.a.y) / L); k.indoors = false; k.top = null;
  const flat = (x0: number, x1: number, z0: number, z1: number, y: number, look: Look, from?: V) => k.face([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], look, from);
  /** The sides, the ends and the underside of something that has its top covered. */
  const under = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, side: Look, low: Look) => {
    k.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], side).face([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], side);
    k.face([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], side).face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], side);
    k.face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], low);
  };

  // the road over it: poured in slabs, each a little different, with tar in the joints and in the cracks
  const inner = H - RAIL_THICK, lane = inner - 0.38, slabs = Math.max(1, Math.round(L / SLAB));
  for (let i = 0; i < slabs; i++) {
    const x0 = (L * i) / slabs, x1 = (L * (i + 1)) / slabs, t = some(0.9, 1.08);
    k.indoors = true; flat(x0, x1, -lane, lane, 0, { layer: 'concrete', tint: [0.3 * t, 0.3 * t, 0.315 * t], rough: 0.95 }, [0, 0, 0]); k.indoors = false; // wheels kept the moss off it: that grows along the rails
    for (const s of [-1, 1]) flat(x0, x1, s < 0 ? -inner : lane, s < 0 ? -lane : inner, 0, { ...OLD, tint: [0.56 * t, 0.55 * t, 0.5 * t] }, [0, 0, 0]);
    flat(Math.max(0, x0 - 0.035), Math.min(L, x0 + 0.035), -inner, inner, 0.006, TAR);
    for (let n = 0; n < 2; n++) if (rnd() < 0.7) { // a crack, filled with tar
      let x = some(x0, x1), z = some(-lane, lane) * 0.8, turn = rnd() * Math.PI * 2; const w = some(0.018, 0.032);
      for (let j = 0; j < 7; j++) {
        const far = some(0.35, 0.9), x2 = x + Math.cos(turn) * far, z2 = z + Math.sin(turn) * far; if (x2 < 0.2 || x2 > L - 0.2 || Math.abs(z2) > lane) break; const nx = -Math.sin(turn) * w, nz = Math.cos(turn) * w;
        k.face([[x + nx, 0.007, z + nz], [x2 + nx, 0.007, z2 + nz], [x2 - nx, 0.007, z2 - nz], [x - nx, 0.007, z - nz]], TAR, undefined, [0, 1, 0]); x = x2; z = z2; turn += some(-0.8, 0.8);
      }
    }
  }
  flat(L - 0.035, L, -inner, inner, 0.006, TAR);

  // the road's lines carry on, worn through in places
  const line = (z: number, w: number, c: V) => { for (let x = 0.05; x < L - 0.05;) { const to = Math.min(L - 0.05, x + some(0.7, 4.2)), t = some(0.72, 1); flat(x, to, z - w / 2, z + w / 2, 0.012, { layer: 'concrete', tint: [c[0] * t, c[1] * t, c[2] * t], rough: 0.85 }, [0, 0, 0]); x = to + (rnd() < 0.55 ? some(0.02, 0.09) : some(0.15, 0.5)); } };
  if (b.paint) for (const z of [-0.14, 0.14]) line(z, 0.11, YELLOW);
  if (b.paint === 2) for (const s of [-1, 1]) line(s * Math.min(H - 1, HIGHWAY_LANE), 0.12, WHITE);
  if (b.arch) return archOver(k, b, b.arch, deck, groundAt, rnd); // the old one at the end of town: all but its road is its own

  // the rails: a curb, posts, bars and a cap
  const bays = Math.max(1, Math.round(L / BAY)), wide = L / bays;
  for (const s of [-1, 1]) {
    const z = s * (H - RAIL_THICK / 2); k.top = HIGH;
    k.box(L / 2, 0, z, L, 0.2, RAIL_THICK, OLD).box(L / 2, HIGH - 0.15, z, L, 0.15, RAIL_THICK + 0.05, CEMENT);
    for (let i = 0; i <= bays; i++) {
      const x = Math.min(L - 0.24, Math.max(0.24, i * wide)), end = i === 0 || i === bays;
      if (end) k.box(x, 0, z, 0.48, HIGH + 0.14, RAIL_THICK + 0.1, CEMENT).box(x, HIGH + 0.14, z, 0.56, 0.07, RAIL_THICK + 0.18, OLD); else k.box(x, 0.2, z, 0.3, HIGH - 0.35, RAIL_THICK + 0.02, CEMENT);
      if (i < bays) for (let j = 1; j <= BARS; j++) { // one is broken off here and there
        const at = i * wide + 0.15 + ((wide - 0.3) * j) / (BARS + 1), gone = rnd() < 0.035; k.beam([at, 0.2, z], [at, gone ? some(0.28, 0.45) : HIGH - 0.15, z], 0.11, 0.11, CEMENT, [0, 0, 1], gone);
      }
    }
  }

  // below: the slab, its edge standing out a little, the girders and the ribs between them
  k.top = 0; under(0, L, -0.3, 0, -H - 0.07, H + 0.07, OLD, DARK);
  for (const s of [-0.72, 0, 0.72]) under(0, L, -0.96, -0.3, s * H - 0.24, s * H + 0.24, OLD, DARK);
  for (let i = 0, n = Math.max(1, Math.round(L / 4)); i <= n; i++) under(Math.max(0, (L * i) / n - 0.13), Math.min(L, (L * i) / n + 0.13), -0.7, -0.3, -0.72 * H, 0.72 * H, DARK, DARK);
  for (const { t, down } of piers(deck, groundAt)) {
    const low = down - DECK_TOP; k.top = -0.96; k.box(t, low, 0, 1.4, -1.26 - low, 1.5 * H, OLD).box(t, -1.26, 0, 1.6, 0.3, 1.5 * H + 0.2, CEMENT).box(t, low, 0, 1.6, 1.4, 1.5 * H + 0.2, CEMENT);
  }
  k.top = null;
}
