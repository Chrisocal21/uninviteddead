/** Draws what moves on a prep table: the crank of the grinder, the pestle, and the food as it goes from one to the next. The table itself stands with the furniture. What you do there is in `prep.ts`. */
import { BoxGeometry, Color, CylinderGeometry, Group, LatheGeometry, Mesh, MeshStandardNodeMaterial, SphereGeometry, Vector2, type BufferGeometry, type Object3D } from 'three/webgpu';
import type { ItemId } from '../loot/loot';
import { lying } from '../world/campsite';
import { cut } from './broth';
import { patty } from './patty';
import { TABLE, type PrepId } from './prep';

type At = { x: number; y: number; z: number; yaw: number };
/** What is being done at one of them: how far (0 to 1), how much of it, and where the hand is in its round (0 to 1). */
export type Job = { at: At; id: PrepId; k: number; n: number; beat: number };
const SEEN = 26, MOST = 8;
const part = (g: BufferGeometry, color: string, x: number, y: number, z: number, rough: number, metal = 0) => { const m = new Mesh(g, new MeshStandardNodeMaterial({ color: new Color(color).multiplyScalar(0.42), roughness: rough, metalness: metal })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const clamp = (v: number) => Math.min(1, Math.max(0, v));

export function createPrepView(things: ReadonlyMap<ItemId, Object3D>) {
  const object = new Group(), drawn = new Map<At, { g: Group; crank: Group; pestle: Group; knife: Object3D; turn: number }>(); object.name = 'prep';
  const { grinder: g, mortar: m, bowl: b, board: c, tray: t, long, deep, high } = TABLE, u = (x: number) => x - long / 2, v = (z: number) => z - deep / 2;
  const iron = '#5d6061', wood = '#7a4f2c';
  const makeTable = (p: At) => {
    const o = new Group(), crank = new Group(), pestle = new Group(); crank.position.set(u(g.x) + 0.078, high + g.up, v(g.z));
    crank.add(part(new CylinderGeometry(0.011, 0.011, 0.026, 12).rotateZ(Math.PI / 2), iron, 0.012, 0, 0, 0.45, 0.4), part(new BoxGeometry(0.008, 0.118, 0.017), iron, 0.024, -0.052, 0, 0.45, 0.4), part(new CylinderGeometry(0.0105, 0.0135, 0.082, 14).rotateZ(Math.PI / 2), wood, 0.07, -0.103, 0, 0.6));
    pestle.add(part(new LatheGeometry([[0, 0], [0.012, 0.001], [0.0185, 0.009], [0.0185, 0.022], [0.0125, 0.045], [0.0105, 0.1], [0.0135, 0.128], [0.0115, 0.14], [0, 0.144]].map(([x, y]) => new Vector2(x, y)), 18), '#7d7a72', 0, 0, 0, 0.9)); pestle.position.set(u(m.x), high + m.up - 0.02, v(m.z)); pestle.rotation.set(0.12, 0, -0.42);
    const { object: knife } = lying(things.get('knife')!, 'knife'); knife.position.set(u(c.x), high + c.up, v(c.z) - c.deep / 2 + 0.045); o.add(knife);
    o.add(crank, pestle); o.position.set(p.x, p.y, p.z); o.rotation.y = p.yaw; object.add(o); return { g: o, crank, pestle, knife, turn: 0 };
  };
  // the food, once, for the table you stand at
  const food = new Group(), copy = (id: ItemId, size: number) => { const { object: o, size: s } = lying(things.get(id)!, id), h = new Group(); o.scale.multiplyScalar(size / Math.max(s.x, s.y, s.z)); h.add(o); food.add(h); return h; }; food.visible = false; object.add(food);
  const chunks = [0, 1].map(() => copy('cubes', 0.095)), heap = copy('ground', 0.125), nettle = copy('nettle', 0.2), onion = copy('chopped', 0.08), bowlful = copy('ground', 0.19);
  const slabs = [0, 1].map(() => copy('raw', 0.15)), whole = [0, 1].map(() => copy('onion', 0.072)), dice = Array.from({ length: 22 }, (_, i) => { const meat = i < 14, m = part(cut(meat ? 0.0125 : 0.0075, i * 1.7, meat ? 0.85 : 0.5), meat ? (i % 4 === 3 ? '#d9a698' : '#9c3231') : i % 3 ? '#ece2cb' : '#d9c7a0', 0, 0, 0, 0.42); m.rotation.y = i * 1.9; food.add(m); return m; });
  const strands = Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, r = 0.028 * Math.sqrt((i + 0.5) / 9), s = part(new CylinderGeometry(0.0038, 0.0034, 1, 6).translate(0, -0.5, 0), i % 3 ? '#a63d39' : '#c98a7c', u(g.x) - 0.088, high + g.up + r * Math.sin(a), v(g.z) + r * Math.cos(a), 0.4); s.rotation.z = -0.35 - 0.12 * (i % 4); food.add(s); return s; });
  const green = part(new SphereGeometry(0.05, 22, 10).scale(1, 0.24, 1), '#4c6230', u(m.x), high + m.up - 0.021, v(m.z), 0.95), flecks = Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, r = 0.1 * Math.sqrt((i + 0.5) / 16), f = part(new BoxGeometry(0.009, 0.002, 0.006), i % 3 ? '#49662f' : '#d9cfa8', u(b.x) + r * Math.cos(a), high + b.up - 0.004, v(b.z) + r * Math.sin(a), 0.9); f.rotation.y = a; food.add(f); return f; }); food.add(green);
  const patties = Array.from({ length: MOST }, (_, i) => { const one = patty(0, 0, i); one.mesh.position.set(u(c.x) - 0.155 + (i % 4) * 0.104 + 0.004 * Math.sin(i * 5), high + c.up, v(c.z) - 0.015 + Math.floor(i / 4) * 0.112); one.mesh.rotation.y = i * 0.8; one.mesh.castShadow = true; food.add(one.mesh); return one.mesh; });
  let lies = 0, last: Job | null = null;
  const lay = (j: Job) => {
    const { id, k, n } = j, slice = id === 'cut', grind = id === 'grind', crush = id === 'crush', mix = id === 'mix';
    // under the knife: whole at first, and piece by piece it gets small
    slabs.forEach((o, i) => { const from = i * 0.3, left = 1 - clamp((k - from) / 0.32); o.visible = slice && left > 0.05 && n > i; o.position.set(u(c.x) - 0.1 + i * 0.125 - 0.03 * (1 - left), high + c.up, v(c.z) + 0.035); o.rotation.y = 0.5 + i * 0.7; o.scale.set(left * 0.8 + 0.2, 1, 1); });
    whole.forEach((o, i) => { o.visible = slice && n > 1 && k < 0.72 + i * 0.12 && (i < 1 || n > 4); o.position.set(u(c.x) + 0.17, high + c.up, v(c.z) - 0.03 + i * 0.085); });
    dice.forEach((o, i) => { const meat = i < 14, q = meat ? i / 14 : (i - 14) / 8, from = meat ? 0.05 + q * 0.55 : 0.72 + q * 0.24, a = i * 2.39996, r = (meat ? 0.062 : 0.034) * Math.sqrt(q + 0.06); o.visible = slice && k > from && (meat || n > 1); o.position.set(u(c.x) + (meat ? -0.12 + q * 0.13 : 0.155) + r * Math.cos(a), high + c.up + (meat ? 0.011 : 0.004), v(c.z) + 0.03 + r * Math.sin(a)); });
    chunks.forEach((o, i) => { o.visible = grind && k < 0.86 - i * 0.3; o.position.set(u(g.x) + 0.005 + (i ? 0.018 : -0.012), high + g.up + 0.098 - 0.045 * clamp((k - (i ? 0 : 0.35)) / 0.5), v(g.z) + (i ? 0.01 : -0.008)); o.rotation.set(0.5, i * 1.8, 0.4); o.scale.setScalar(1 - 0.25 * k); });
    heap.visible = grind && k > 0.12; const much = Math.min(1, 0.62 + 0.11 * n); heap.position.set(u(t.x), high + 0.01, v(t.z)); heap.scale.setScalar(much * (0.35 + 0.65 * clamp((k - 0.12) / 0.85)) ** 0.8);
    strands.forEach((s, i) => { s.visible = grind && k > 0.05 && k < 0.97; s.scale.set(1, 0.03 + 0.1 * clamp(k * 6 - 0.3 + 0.1 * Math.sin(i * 3 + j.beat * 6.28)), 1); });
    nettle.visible = onion.visible = crush && k < 0.62; nettle.position.set(u(c.x) - 0.05, high + c.up, v(c.z) + 0.05); nettle.rotation.y = 0.4; onion.position.set(u(c.x) - 0.17, high + c.up, v(c.z) - 0.02); nettle.scale.setScalar(k < 0.3 ? 1 : 0.8);
    green.visible = crush; green.scale.set(0.8 + 0.2 * k, 0.35 + 0.75 * k, 0.8 + 0.2 * k); (green.material as MeshStandardNodeMaterial).color.set(k < 0.5 ? '#5b7838' : '#4c6230').multiplyScalar(0.42);
    const made = mix ? Math.min(MOST, Math.floor(clamp((k - 0.42) / 0.55) * n * 2 + 1e-6)) : 0; patties.forEach((o, i) => { o.visible = mix && i < made; }); const left = mix ? 1 - clamp((k - 0.42) / 0.55) : 0;
    bowlful.visible = mix && left > 0.04; bowlful.position.set(u(b.x), high + b.up - 0.052 + 0.02 * left, v(b.z)); bowlful.scale.setScalar(0.45 + 0.55 * left); bowlful.rotation.set(0.08 * Math.sin(j.beat * 6.28), k * 5, 0.08 * Math.cos(j.beat * 6.28)); flecks.forEach((f, i) => { f.visible = mix && left > 0.3; f.position.y = high + b.up + 0.012 + 0.007 * Math.sin(i * 3) - 0.012 * clamp(k * 3) - (1 - left) * 0.02; });
  };
  return {
    object,
    /** The tables there are. */
    show(all: readonly At[]) { for (const [p, d] of drawn) if (!all.includes(p)) { object.remove(d.g); drawn.delete(p); } for (const p of all) { const d = drawn.get(p) ?? makeTable(p); drawn.set(p, d); d.g.position.set(p.x, p.y, p.z); d.g.rotation.y = p.yaw; } },
    update(dt: number, eye: { x: number; z: number }, job: Job | null) {
      for (const [p, d] of drawn) {
        d.g.visible = Math.hypot(p.x - eye.x, p.z - eye.z) < SEEN; if (!d.g.visible) continue; const on = job?.at === p ? job : null;
        d.knife.visible = on?.id !== 'cut'; if (on?.id === 'grind') d.crank.rotation.x = -on.beat * Math.PI * 2;
        const beat = on?.id === 'crush' ? on.beat : null, into = beat === null ? 0 : Math.sin(Math.PI * beat); d.turn += beat === null ? 0 : dt * 2.2; // up and down, and round the bowl of it
        d.pestle.position.set(u(m.x) + (beat === null ? 0 : 0.016 * Math.cos(d.turn)), high + m.up - 0.02 + (beat === null ? 0 : 0.045 * (1 - into)), v(m.z) + (beat === null ? 0 : 0.016 * Math.sin(d.turn))); if (beat === null) d.pestle.rotation.set(0.12, 0, -0.42); else d.pestle.rotation.set(0.16 * Math.sin(d.turn), 0, 0.16 * Math.cos(d.turn));
      }
      if (job) { last = job; lies = 1.1; } else if ((lies -= dt) <= 0) last = null; // it lies there for a moment before it is in your pack
      food.visible = !!last; if (!last) return; const { at } = last; food.position.set(at.x, at.y, at.z); food.rotation.y = at.yaw; lay(job ?? { ...last, k: last.k > 0.9 ? 1 : last.k });
    },
    /** All of it here while the shaders are made; null puts it away. */
    warm(at: At | null) { food.visible = !!at; if (at) { food.position.set(at.x, at.y, at.z); food.traverse((o) => { o.visible = true; }); } },
  };
}
