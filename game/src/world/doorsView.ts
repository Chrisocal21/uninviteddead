/** Draws the doors of the buildings you can go into, and swings them. */
import { DoubleSide, Group, Mesh, MeshStandardNodeMaterial, PlaneGeometry, type Material, type PerspectiveCamera } from 'three/webgpu';
import { LEAF, type Door } from './doors';
import { shaded } from './facade';
import { look, yawOf } from './fronts';
import { THICK } from './inside';
import { Kit, type Look } from './kit';
import type { PlanName } from './plans';

/** How far one swings (radians), how long that takes (s), and how far off they are drawn (m). */
const WIDE = 1.62, TIME = 0.32, DRAWN = 110;
/** The front door of each, and whether there is glass in it. */
const FRONT: Record<PlanName, [Look, boolean]> = {
  house: [look('door', 0.95), false], store: [look('boards', 0.24, 0.36, 0.28), true], diner: [look('steel', 0.62, 0.6, 0.56, 0.5), true], clinic: [look('steel', 0.7, 0.72, 0.7, 0.5), true], workshop: [look('planks', 0.7, 0.62, 0.52), false],
  hardware: [look('boards', 0.42, 0.15, 0.11), true], sports: [look('panel', 1.1), true], bakery: [look('boards', 0.66, 0.6, 0.46), true], barber: [look('boards', 0.16, 0.24, 0.34), true], theatre: [look('panel', 0.75), true], drugs: [look('boards', 0.26, 0.4, 0.36), true], tavern: [look('panel', 0.7), false], shoes: [look('boards', 0.5, 0.45, 0.36), true],
  thrift: [look('boards', 0.36, 0.42, 0.4), true], bank: [look('panel', 0.9), true], books: [look('boards', 0.2, 0.3, 0.24), true], grocery: [look('steel', 0.6, 0.6, 0.57, 0.45), true], auto: [look('steel', 0.5, 0.52, 0.52, 0.5), true], feed: [look('planks', 1.1, 0.95, 0.8), false], laundry: [look('steel', 0.62, 0.62, 0.58, 0.45), true], florist: [look('boards', 0.62, 0.68, 0.56), true],
};
/** And the one at the back. */
const REAR = look('steel', 0.42, 0.43, 0.4, 0.6);
const METAL = look('plain', 0.42, 0.42, 0.4, 0.3), DARK = look('wood', 0.35, 0.32, 0.3);

export function leaf(wide: number, high: number, to: 1 | -1, paint: Look, material: Material, glazed = false) {
  if (glazed) return shopLeaf(wide, high, to, paint, material); const k = new Kit(); k.indoors = true; const w = wide - 0.015, m = (to * wide) / 2, rail = { ...paint, tint: paint.tint!.map((v) => v * 0.8) as [number, number, number] };
  k.box(m, 0.015, 0, w, high - 0.03, LEAF * 0.7, paint);
  for (const y of [0.015, high * 0.46, high - 0.165]) k.box(m, y, 0, w, 0.15, LEAF, rail);
  for (const x of [0.07, wide - 0.07]) k.box(to * x, 0.02, 0, 0.12, high - 0.04, LEAF * 0.98, rail);
  k.box(to * (wide - 0.1), 0.98, 0, 0.05, 0.05, LEAF + 0.12, DARK);
  const mesh = new Mesh(k.geometry(), material); mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'door'; return mesh;
}

/** A shop's: a frame round a tall pane, with a bar to push. */
function shopLeaf(wide: number, high: number, to: 1 | -1, paint: Look, material: Material) {
  const k = new Kit(); k.indoors = true; const st = 0.095, e = shaded(paint, 0.86), at = (a: number, b: number, y0: number, y1: number, l: Look, t = LEAF * 0.9) => k.box((to * (a + b)) / 2, y0, 0, b - a, y1 - y0, t, l);
  at(0.008, st, 0.015, high - 0.015, paint); at(wide - st, wide - 0.008, 0.015, high - 0.015, paint); at(st, wide - st, 0.015, 0.27, e); at(st, wide - st, high - 0.13, high - 0.015, e); for (const [a, b, y0, y1] of [[st, st + 0.014, 0.27, high - 0.13], [wide - st - 0.014, wide - st, 0.27, high - 0.13], [st, wide - st, 0.27, 0.284], [st, wide - st, high - 0.144, high - 0.13]]) at(a, b, y0, y1, e, LEAF * 0.5);
  at(st * 0.6, wide - st * 0.6, 1.0, 1.045, METAL, LEAF + 0.075); at(st + 0.06, wide - st - 0.06, 0.03, 0.24, METAL, LEAF + 0.006); at(wide - 0.075, wide - 0.03, 0.88, 1.2, METAL, LEAF + 0.012);
  const mesh = new Mesh(k.geometry(), material), glass = new Mesh(new PlaneGeometry(wide - st * 2, high - 0.4), clearGlass()); mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'door'; glass.position.set((to * wide) / 2, 0.27 + (high - 0.4) / 2, 0); glass.renderOrder = 2; glass.name = 'door glass'; mesh.add(glass); return mesh;
}
let clear: MeshStandardNodeMaterial | null = null;
/** The panes of the doors and windows you can go through. */
export const clearGlass = () => (clear ??= new MeshStandardNodeMaterial({ color: '#9fb0ae', roughness: 0.12, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false, side: DoubleSide }));

export function createDoors(all: Door[], material: Material) {
  const object = new Group(); object.name = 'doors';
  const hung = all.map((o) => {
    const { s, hole, d, out } = o, wide = (hole.to - hole.from) / (o.hinge === 'both' ? 2 : 1), inner = d - out * (THICK - LEAF / 2);
    const parts = (o.hinge === 'both' ? (['from', 'to'] as const) : [o.hinge]).map((side) => {
      const p = s.at(hole[side], inner), g = new Group(), to = side === 'from' ? 1 : -1, yaw = yawOf(s.outer[0].side);
      g.position.set(p.x, s.floor, p.z); g.rotation.y = yaw; g.add(out < 0 ? leaf(wide, hole.y1, to, FRONT[s.plan][0], material, FRONT[s.plan][1]) : leaf(wide, hole.y1, to, s.plan === 'house' ? FRONT.house[0] : REAR, material)); object.add(g);
      g.rotation.order = 'YXZ'; return { g, yaw, to, turn: -out * to };
    });
    return { o, parts, at: s.at((hole.from + hole.to) / 2, d), now: -1, wear: 0, jolt: 0 };
  });
  return {
    object,
    /** How beaten up it is, 0 to 1: it hangs crooked and gives at the latch. `hit`: it was struck just now. */
    wear(o: Door, share: number, hit = false) { const h = hung.find((k) => k.o === o); if (!h) return; h.wear = share; if (hit) h.jolt = 1; else h.now = -1; },
    update(dt: number, { position: c }: PerspectiveCamera) {
      for (const h of hung) {
        const goal = h.o.open ? 1 : 0, was = h.now, shut = h.jolt > 0 || was < 0; h.jolt = Math.max(0, h.jolt - dt / 0.4);
        h.now = was < 0 ? goal : goal > was ? Math.min(goal, was + dt / TIME) : Math.max(goal, was - dt / TIME);
        const seen = Math.hypot(h.at.x - c.x, h.at.z - c.z) < DRAWN, e = h.now * h.now * (3 - 2 * h.now);
        for (const { g, yaw, turn, to } of h.parts) { g.visible = seen && !h.o.broken; if (h.now !== was || shut) { const give = (1 - e) * (0.035 * h.wear + 0.05 * h.jolt * h.jolt * Math.abs(Math.cos((1 - h.jolt) * 14))); g.rotation.y = yaw + turn * (WIDE * e + give); g.rotation.z = -to * 0.022 * h.wear * (1 - e); } }
      }
    },
  };
}
