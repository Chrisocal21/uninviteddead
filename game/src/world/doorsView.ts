/** Draws the doors of the buildings you can go into, and swings them. */
import { Group, Mesh, type Material, type PerspectiveCamera } from 'three/webgpu';
import { LEAF, type Door } from './doors';
import { look, yawOf } from './fronts';
import { THICK } from './inside';
import { Kit } from './kit';

/** How far one swings (radians), how long that takes (s), and how far off they are drawn (m). */
const WIDE = 1.62, TIME = 0.32, DRAWN = 110;
const PAINT = { house: look('door', 0.95), store: look('green', 0.8), diner: look('trim', 0.5, 0.32, 0.28), clinic: look('trim', 0.62, 0.7, 0.72), workshop: look('planks', 0.7, 0.62, 0.52) };
const DARK = look('wood', 0.35, 0.32, 0.3);

export function leaf(wide: number, high: number, to: 1 | -1, paint: ReturnType<typeof look>, material: Material) {
  const k = new Kit(); k.indoors = true; const w = wide - 0.015, m = (to * wide) / 2, rail = { ...paint, tint: paint.tint!.map((v) => v * 0.8) as [number, number, number] };
  k.box(m, 0.015, 0, w, high - 0.03, LEAF * 0.7, paint);
  for (const y of [0.015, high * 0.46, high - 0.165]) k.box(m, y, 0, w, 0.15, LEAF, rail);
  for (const x of [0.07, wide - 0.07]) k.box(to * x, 0.02, 0, 0.12, high - 0.04, LEAF * 0.98, rail);
  k.box(to * (wide - 0.1), 0.98, 0, 0.05, 0.05, LEAF + 0.12, DARK);
  const mesh = new Mesh(k.geometry(), material); mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'door'; return mesh;
}

export function createDoors(all: Door[], material: Material) {
  const object = new Group(); object.name = 'doors';
  const hung = all.map((o) => {
    const { s, hole, d, out } = o, wide = (hole.to - hole.from) / (o.hinge === 'both' ? 2 : 1), inner = d - out * (THICK - LEAF / 2);
    const parts = (o.hinge === 'both' ? (['from', 'to'] as const) : [o.hinge]).map((side) => {
      const p = s.at(hole[side], inner), g = new Group(), to = side === 'from' ? 1 : -1, yaw = yawOf(s.outer[0].side);
      g.position.set(p.x, s.floor, p.z); g.rotation.y = yaw; g.add(leaf(wide, hole.y1, to, PAINT[s.plan], material)); object.add(g);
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
