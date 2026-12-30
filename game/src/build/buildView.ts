/** Draws anything made of the kit, in the town's own worn textures: a house on the street and your base come out of the same code. */
import { BufferAttribute, BufferGeometry, DoubleSide, EdgesGeometry, Group, LineBasicNodeMaterial, LineSegments, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, type Material, type PerspectiveCamera } from 'three/webgpu';
import type { V } from '../world/fronts';
import { pierced } from '../world/inside';
import { Kit, type Look } from '../world/kit';
import { boarded, leaf } from '../world/doorsView';
import { createLeaves } from '../world/leaves';
import { CELL, DECK, STOREY, THICK, at, eaveOf, edges, filed, isRoof, isWall, pitch, roofOn, type Kind, type Land, type Piece } from './pieces';
import { COVERS, FLOORS, PLASTER, WALLS, look, wallLook } from './skins';
import { sound } from './siege';
import { footing, holeOf, stepsOf } from './stand';

const TRIM = look('house_trim', 0.95), UNDER = look('house_trim', 0.5, 0.48, 0.45), BASE = look('concrete', 0.72), BEAM = look('wood', 0.5, 0.45, 0.4), PAINT = [look('door', 0.95), look('green', 0.8), look('trim', 0.5, 0.32, 0.28), look('planks', 0.7, 0.62, 0.52)];
/** How far a roof hangs over (m), how wide a block of it is drawn together (yours, which changes often, and the town's), how far off the fine work shows, and how far a piece looks for its neighbors. */
const EAVE = 0.45, BLOCK = 14, STREET = 34, NEAR = 70, REACH = 5, GONE = 99;
const darker = (l: Look, k: number): Look => ({ ...l, tint: l.tint!.map((t) => t * k) as V });
type Out = { shell: Kit; trim: Kit; glass: Kit };

const doorPaint = (p: Piece) => PAINT[p.mat === 7 && !p.paint ? 0 : (p.mat + p.paint) % PAINT.length];
/** How beaten up a piece looks: 0 to 3. */
export const stageOf = (p: Piece) => Math.min(3, Math.ceil((1 - sound(p)) * 4 - 0.6));
const HOLE = look('plain', 0.05, 0.045, 0.04), RAW = look('planks', 0.95, 0.8, 0.6), RUBBLE = look('concrete', 0.6);
/** Splintered boards and holes, on both sides of a wall. */
function battered(k: Kit, p: Piece, stage: number) {
  const h = holeOf(p), half = p.w / 2, hard = p.mat === 4 || p.mat === 5; let s = Math.abs(Math.round(p.x * 71 + p.z * 131 + p.y * 17)) + 1; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < stage * 3; i++) {
    const wide = 0.3 + rnd() * 0.45, y = 0.45 + rnd() * 1.25, u = (rnd() - 0.5) * (p.w - wide - 0.5), tall = 0.1 + rnd() * 0.1, tip = (rnd() - 0.5) * 0.16;
    if (h && u + wide / 2 > h.from - half - 0.12 && u - wide / 2 < h.to - half + 0.12 && y + tall > h.y0 - 0.12) continue;
    for (const [v, out] of [[0.008, 1], [-THICK - 0.008, -1]]) {
      k.beam([u - wide / 2, y, v], [u + wide / 2, y + tip, v], 0.014, tall, HOLE);
      if (hard) { for (let j = 0; j < 3; j++) k.box(u + (rnd() - 0.5) * wide, 0, v + out * (0.08 + rnd() * 0.12), 0.09, 0.06, 0.08, RUBBLE); continue; }
      k.beam([u - wide * 0.55, y + 0.03, v + out * 0.012], [u - wide * 0.08, y - 0.02 + tip, v + out * 0.075], 0.02, tall * 0.55, RAW).beam([u + wide * 0.56, y + tip, v + out * 0.012], [u + wide * 0.2, y + tip - 0.05, v + out * 0.06], 0.02, tall * 0.5, RAW);
    }
  }
}

/** `by`: what stands near it, which decides where walls run on, where a roof ends and where its gables are. */
export function draw({ shell, trim, glass }: Out, p: Piece, by: Piece[], heightAt: Land['heightAt']) {
  const box = (k: Kit, u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, l: Look) => k.box((u0 + u1) / 2, y0, (v0 + v1) / 2, u1 - u0, y1 - y0, v1 - v0, l), half = p.w / 2, deep = p.d / 2;
  const own = () => { for (const k of [shell, trim, glass]) k.at(p.x, p.y, p.z, p.yaw); }, within = (on: boolean, top: number | null = null) => { for (const k of [shell, trim]) { k.indoors = on; k.top = top; } };
  own(); within(false);
  if (isWall(p.kind)) {
    // boards and bricks run on from one wall to the next: every wall that faces this way is measured from the same spot, over the floor of the house
    const floor = Math.min(p.y, ...by.filter((q) => q.kind === 'foundation' && q.y < p.y + 0.3 && Math.abs((p.y - q.y) / STOREY - Math.round((p.y - q.y) / STOREY)) < 0.05).map((q) => q.y)), c = Math.cos(p.yaw), s = Math.sin(p.yaw), u = p.x * c - p.z * s, v = p.x * s + p.z * c, y = p.y - floor;
    const m = WALLS[p.mat], out = wallLook(p.mat, p.paint), inner = m.inside || p.town ? PLASTER : darker(out, 0.72), h = holeOf(p), parts = pierced(p.w, h ? [h] : [], STOREY).map(([a, b, y0, y1]) => [a - half, b - half, y0, y1]), e = 0.012;
    const eave = by.reduce((m, q) => (isRoof(q.kind) ? Math.max(m, eaveOf(q) - floor) : m), -Infinity);
    shell.at(0, floor, 0, p.yaw); within(p.mat === 7, eave > 0 ? eave : null);
    for (const [a, b, y0, y1] of parts) shell.face([[u + a, y + y0, v], [u + b, y + y0, v], [u + b, y + y1, v], [u + a, y + y1, v]], out, [0, 0, 0]);
    own(); within(true, STOREY - DECK);
    for (const [a, b, y0, y1] of parts) box(shell, Math.max(a, -half + e), Math.min(b, half - e), y0, Math.min(y1, STOREY - 0.01), -THICK, -e, inner);
    within(p.mat === 7);
    for (const k of [-1, 1]) { // a board down the corner, where no other wall carries on
      const end = at(p, k * p.w, -0.01), on = by.some((q) => isWall(q.kind) && Math.abs(q.y - p.y) < 0.3 && Math.cos(q.yaw - p.yaw) > 0.98 && Math.hypot(q.x - end.x, q.z - end.z) < 0.6 + Math.abs(q.w - p.w));
      if (m.corners && !on) trim.slab(k < 0 ? -half : half - 0.11, k < 0 ? -half + 0.11 : half, 0, STOREY, 0, 0.035, TRIM);
    }
    const stage = p.kind === 'door' ? 0 : stageOf(p); if (stage) battered(trim, p, stage);
    if (h) {
      const a = h.from - half, b = h.to - half;
      if (p.kind === 'window') {
        trim.slab(a - 0.1, a, h.y0 - 0.1, h.y1 + 0.1, 0, 0.06, TRIM).slab(b, b + 0.1, h.y0 - 0.1, h.y1 + 0.1, 0, 0.06, TRIM).slab(a, b, h.y1, h.y1 + 0.1, 0, 0.06, TRIM).slab(a - 0.14, b + 0.14, h.y0 - 0.1, h.y0, 0, 0.12, TRIM);
        trim.box(0, h.y0, -0.09, 0.05, h.y1 - h.y0, 0.05, TRIM).box(0, (h.y0 + h.y1) / 2 - 0.025, -0.09, b - a, 0.05, 0.045, TRIM);
        for (const [x0, x1, y0, y1] of [[a - 0.08, a, h.y0, h.y1 + 0.08], [b, b + 0.08, h.y0, h.y1 + 0.08], [a, b, h.y1, h.y1 + 0.08], [a - 0.08, b + 0.08, h.y0 - 0.06, h.y0]]) box(trim, x0, x1, y0, y1, -THICK - 0.02, -THICK + 0.01, TRIM); // round it in the room
        if (!p.gone) glass.face([[a, h.y0, -0.09], [b, h.y0, -0.09], [b, h.y1, -0.09], [a, h.y1, -0.09]], TRIM);
      } else {
        for (const [v0, v1] of [[0, 0.07], [-THICK - 0.03, -THICK]]) for (const [x0, x1, y0, y1] of [[a - 0.12, a, 0, h.y1 + 0.12], [b, b + 0.12, 0, h.y1 + 0.12], [a, b, h.y1, h.y1 + 0.12]]) box(trim, x0, x1, y0, y1, v0, v1, TRIM);
        const st = stepsOf(p, by, heightAt);
        if (st) { const n = Math.max(1, Math.round((st.long - 0.5) / 0.3)); for (let i = 0; i < n; i++) box(shell, -0.85, 0.85, -st.drop - 0.5, -(st.drop * i) / n - 0.02, i ? 0.2 + i * 0.3 : 0, 0.5 + i * 0.3, BASE); }
      }
    }
  } else if (p.kind === 'foundation') {
    const f = FLOORS[p.mat].look, down = footing(p, heightAt);
    for (const { yaw, long, deep: across } of edges(p)) { shell.at(p.x, p.y, p.z, yaw); shell.face([[-long / 2, -down, across / 2], [long / 2, -down, across / 2], [long / 2, 0, across / 2], [-long / 2, 0, across / 2]], BASE); }
    own(); within(covered(p, by)); shell.face([[-half, 0, deep], [half, 0, deep], [half, 0, -deep], [-half, 0, -deep]], f);
  } else if (p.kind === 'floor') {
    const e = 0.02, f = FLOORS[p.mat].look; within(true); if (p.town) shell.face([[-half, -0.03, -deep], [half, -0.03, -deep], [half, -0.03, deep], [-half, -0.03, deep]], BEAM); within(covered(p, by)); // the one nobody sees keeps the sun out along the top of the walls
    const rough = p.mat !== 2 && by.some((q) => isWall(q.kind) && WALLS[q.mat].inside);
    shell.face([[-half, 0, deep], [half, 0, deep], [half, 0, -deep], [-half, 0, -deep]], f).face([[-half, -DECK, -deep], [half, -DECK, -deep], [half, -DECK, deep], [-half, -DECK, deep]], rough ? darker(PLASTER, 0.75) : darker(f, 0.7));
    for (const { yaw, long, deep: across } of edges(p)) { shell.at(p.x, p.y, p.z, yaw); shell.face([[-long / 2, -DECK, across / 2 - e], [long / 2, -DECK, across / 2 - e], [long / 2, 0, across / 2 - e], [-long / 2, 0, across / 2 - e]], BEAM); }
  } else if (p.kind === 'stairs') {
    within(covered(p, by)); const n = 13, r = STOREY / n, t = p.d / n, f = FLOORS[p.mat].look, u = Math.min(half - THICK - 0.02, 0.75);
    for (let i = 0; i < n; i++) { const v = deep - (i + 1) * t; box(shell, -u, u, r * (i + 1) - 0.045, r * (i + 1), v - 0.02, v + t + 0.02, f); box(shell, -u + 0.03, u - 0.03, r * i, r * (i + 1) - 0.045, v + t - 0.03, v + t, darker(f, 0.75)); }
    for (const k of [-u, u]) shell.beam([k, 0.02, deep - 0.05], [k, STOREY - 0.12, -deep + 0.02], 0.06, 0.28, BEAM);
  } else roof({ shell, trim, glass }, p, by);
}

/** Is there a roof or a floor over it? */
const covered = (p: Piece, by: Piece[]) => !!p.town || by.some((q) => (isRoof(q.kind) || q.kind === 'floor') && q.y > p.y + 1.5 && Math.abs(q.x - p.x) < 1.6 && Math.abs(q.z - p.z) < 1.6);
function roof({ shell }: Out, p: Piece, by: Piece[]) {
  const cover = COVERS[p.mat].look, half = p.w / 2, deep = p.d / 2, eave = eaveOf(p), sides = edges(p), t = 0.12;
  const next = sides.map((e) => roofOn(by, { x: e.x + (Math.sin(e.yaw) * e.deep) / 2, z: e.z + (Math.cos(e.yaw) * e.deep) / 2 }, eave));
  /** Does the roof beside it go on in the same line? */
  const goes = (k: number) => { const q = next[k]; return !!q && q.kind === p.kind && Math.abs(q.up - p.up) < 0.1 && Math.abs(Math.cos(q.yaw - p.yaw)) > 0.98; }, left = goes(3) ? 0 : EAVE, right = goes(1) ? 0 : EAVE;
  /** The wall under it is what its gables are made of. */
  const under = by.filter((q) => isWall(q.kind) && q.mat !== 7).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0], wall = under ? wallLook(under.mat, under.paint) : wallLook(1, 0), inner = darker(under && WALLS[under.mat].inside ? UNDER : wall, 0.75);
  shell.at(p.x, p.y, p.z, p.yaw);
  const h = (v: number) => pitch(p, v), a = -half - left, b = half + right;
  // one slope, or both sides of the ridge
  const low = next[0] ? 0 : EAVE, back = p.kind === 'ridge' && !next[2] ? EAVE : 0, slab = (v0: number, v1: number) => {
    const y0 = h(v0), y1 = h(v1), flip = v0 < v1, f: V[] = [[a, y0, v0], [b, y0, v0], [b, y1, v1], [a, y1, v1]], top = f.map(([x, y, v]) => [x, y + t, v] as V), order = (q: V[], up: boolean) => (flip !== up ? q : [...q].reverse());
    shell.face(order(top, true), cover, flip ? [b, h(0) + t, 0] : [0, h(0) + t, 0]).face(order(f, false), UNDER);
  };
  if (p.kind === 'slope') slab(deep + low, -deep); else { slab(deep + low, 0); slab(-deep - back, 0); }
  // boards along the edges
  if (!next[0]) shell.beam([a, h(deep + low) + t / 2, deep + low], [b, h(deep + low) + t / 2, deep + low], 0.05, 0.22, TRIM);
  if (back) shell.beam([a, h(-deep - back) + t / 2, -deep - back], [b, h(-deep - back) + t / 2, -deep - back], 0.05, 0.22, TRIM);
  if (p.kind === 'ridge') shell.beam([a, h(0) + t, 0], [b, h(0) + t, 0], 0.22, 0.06, darker(cover, 0.85));
  for (const [open, x] of [[left, a], [right, b]]) if (open) { const run: number[] = p.kind === 'ridge' ? [deep + low, 0, -deep - back] : [deep + low, -deep]; for (let i = 1; i < run.length; i++) shell.beam([x, h(run[i - 1]) + t / 2, run[i - 1]], [x, h(run[i]) + t / 2, run[i]], 0.05, 0.22, TRIM); }
  // the gables: from the top of the walls up to the roof, measured like the walls under them
  const fill = (yaw: number, ps: [number, number][], v: number) => { // ps: [along, over the walls]
    const c = Math.cos(yaw), s = Math.sin(yaw), u = p.x * c - p.z * s, w = p.x * s + p.z * c + v, face: V[] = ps.map(([k, y]) => [u + k, y + 6 * STOREY, w]);
    shell.at(0, eave - 6 * STOREY, 0, yaw).face(face, wall, [0, 0, 0]).face(face.map(([x, y, z]) => [x, y, z - 0.1] as V).reverse(), inner);
  };
  const line = p.kind === 'ridge' ? [deep, 0, -deep] : [deep, -deep], tall = (v: number) => p.up + h(v) + 0.02;
  if (!goes(1)) { const top = line.map((v): [number, number] => [-v, tall(v)]); fill(p.yaw + Math.PI / 2, [[-deep, 0], [deep, 0], ...top.reverse()], half); }
  if (!goes(3)) { const top = line.map((v): [number, number] => [v, tall(v)]); fill(p.yaw - Math.PI / 2, [[-deep, 0], [deep, 0], ...top], half); }
  if (p.kind === 'slope' && !next[2]) fill(p.yaw + Math.PI, [[-half, 0], [half, 0], [half, tall(-deep)], [-half, tall(-deep)]], deep);
}

export function createBuilds(material: Material, heightAt: Land['heightAt']) {
  const object = new Group(); object.name = 'built';
  const pane = new MeshStandardNodeMaterial({ color: '#9fb0ae', roughness: 0.12, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false, side: DoubleSide });
  const blocks = new Map<string, { group: Group; fine: Mesh[]; x: number; z: number; r: number }>(), doors = new Map<Piece, { i: number; x: number; z: number; now: number; jolt: number; /** How it hangs, and `GONE` when it does not. */ yaw: number; lean: number }>(), leaves = createLeaves(material), key = (p: Piece) => { const b = p.town ? STREET : BLOCK; return `${Math.floor(p.x / b)},${Math.floor(p.z / b)},${b}`; };
  object.add(leaves.object);
  const make = (all: Piece[], k: string) => {
    const old = blocks.get(k); if (old) { object.remove(old.group); old.group.traverse((o) => { if (o instanceof Mesh) o.geometry.dispose(); }); blocks.delete(k); }
    const mine = all.filter((p) => key(p) === k); if (!mine.length) return; const by = filed(all);
    const kits = { shell: new Kit(), trim: new Kit(), glass: new Kit() }, group = new Group(), fine: Mesh[] = [];
    for (const p of mine) draw(kits, p, by(p, REACH), heightAt);
    for (const n of ['shell', 'trim', 'glass'] as const) {
      if (!kits[n].triangles) continue;
      const m = new Mesh(kits[n].geometry(), n === 'glass' ? pane : material); m.name = `built ${n}`; m.castShadow = n === 'shell'; m.receiveShadow = n !== 'glass'; if (n === 'glass') m.renderOrder = 2; if (n !== 'shell') fine.push(m); group.add(m);
    }
    const [i, j, b] = k.split(',').map(Number); blocks.set(k, { group, fine, x: (i + 0.5) * b, z: (j + 0.5) * b, r: b * 0.7 }); object.add(group);
  };
  return {
    object, pane,
    /** Draws again whatever is near these, or everything. */
    show(all: Piece[], changed?: Piece[]) {
      const keys = new Set((changed ? changed.flatMap((c) => [...all.filter((q) => Math.abs(q.x - c.x) < CELL * 2.2 && Math.abs(q.z - c.z) < CELL * 2.2), c]) : all).map(key));
      if (!changed) for (const k of blocks.keys()) keys.add(k);
      for (const k of keys) make(all, k);
      const have = all.filter((p) => p.kind === 'door'); if (have.length === doors.size && have.every((p) => doors.has(p))) return;
      const was = new Map(doors); doors.clear(); leaves.fill(have.map((p) => { const h = holeOf(p)!; return boarded(h.to - h.from, h.y1, 1, doorPaint(p)); }));
      have.forEach((p, i) => { const { x, z } = at(p, holeOf(p)!.from - p.w / 2, -THICK + 0.05), d = was.get(p); doors.set(p, { i, x, z, now: d?.now ?? (p.open ? 1 : 0), jolt: d?.jolt ?? 0, yaw: GONE, lean: 0 }); });
    },
    /** It was struck just now. */
    jolt(p: Piece) { const d = doors.get(p); if (d) d.jolt = 1; },
    update(dt: number, { position: c }: PerspectiveCamera) {
      for (const b of blocks.values()) { const on = Math.hypot(b.x - c.x, b.z - c.z) < NEAR + b.r; for (const m of b.fine) m.visible = on; }
      for (const [p, d] of doors) {
        const goal = p.open ? 1 : 0, worn = 1 - sound(p); d.jolt = Math.max(0, d.jolt - dt / 0.4); d.now = goal > d.now ? Math.min(goal, d.now + dt / 0.32) : Math.max(goal, d.now - dt / 0.32);
        const e = d.now * d.now * (3 - 2 * d.now), give = (1 - e) * (0.035 * worn + 0.05 * d.jolt * d.jolt * Math.abs(Math.cos((1 - d.jolt) * 14))), yaw = p.gone ? GONE : p.yaw + 1.62 * e + give, lean = -0.022 * worn * (1 - e);
        if (yaw === d.yaw && lean === d.lean) continue; d.yaw = yaw; d.lean = lean; if (p.gone) leaves.hide(d.i); else leaves.put(d.i, d.x, p.y, d.z, yaw, lean);
      }
    },
  };
}

/** Pieces that are only drawn so far: chalk lines on every edge, and a thin wash of color between them. */
export function createDraft(heightAt: Land['heightAt'], color: string, wash = 0.16) {
  const fill = new MeshBasicNodeMaterial({ color, transparent: true, opacity: wash, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 1 }), ink = new LineBasicNodeMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false }), object = new Group(); let was = '', drawn: (Mesh | LineSegments)[] = [];
  object.name = 'draft'; object.visible = false;
  return {
    object,
    /** `all`: what stands round them, themselves too. `stamp`: changes when any of that does. */
    show(list: Piece[], all: Piece[], stamp: number) {
      object.visible = list.length > 0; if (!list.length) return;
      const k = `${stamp};${list.map((p) => [p.kind, p.x, p.y, p.z, p.yaw, p.up, p.mat].map((v) => (typeof v === 'number' ? v.toFixed(2) : v)).join()).join(';')}`; if (k === was) return; was = k;
      const kit = new Kit(), by = filed(all); for (const p of list) draw({ shell: kit, trim: kit, glass: new Kit() }, p, by(p, REACH), heightAt);
      for (const m of drawn) { object.remove(m); m.geometry.dispose(); }
      const g = kit.geometry(), mesh = new Mesh(g, fill), lines = new LineSegments(new EdgesGeometry(g, 30), ink); mesh.renderOrder = 3; lines.renderOrder = 4; mesh.frustumCulled = lines.frustumCulled = false; drawn = [mesh, lines]; object.add(mesh, lines);
    },
  };
}
/** The snapping grid, chalked on the ground round where the next foundation goes. */
export function createGrid(heightAt: Land['heightAt']) {
  const ink = new LineBasicNodeMaterial({ color: '#efe6d2', transparent: true, opacity: 0.34, depthWrite: false }), g = new BufferGeometry(), object = new LineSegments(g, ink), N = 3, STEPS = 2, at_ = new Float32Array((N * 2 + 2) * 2 * (N * 2 + 1) * STEPS * 6); let was = '';
  g.setAttribute('position', new BufferAttribute(at_, 3)); object.name = 'grid'; object.visible = false; object.frustumCulled = false; object.renderOrder = 2;
  return {
    object,
    show(p: Piece | null) {
      object.visible = !!p; if (!p) return;
      const k = [p.x, p.z, p.yaw].map((v) => v.toFixed(2)).join(); if (k === was) return; was = k; let n = 0;
      const lo = -(N + 0.5) * CELL, long = (N * 2 + 1) * STEPS, put = (u: number, v: number) => { const q = at(p, u, v); at_[n++] = q.x; at_[n++] = heightAt(q.x, q.z) + 0.05; at_[n++] = q.z; };
      for (let i = 0; i <= N * 2 + 1; i++) for (let j = 0; j < long; j++) { const a = lo + i * CELL, b = lo + (j * CELL) / STEPS, c = b + CELL / STEPS; put(a, b); put(a, c); put(b, a); put(c, a); }
      g.getAttribute('position').needsUpdate = true;
    },
  };
}
/** One of these on its own, for its picture in the build menu. */
export function sample(kind: Kind, mat: number, paint: number, material: Material): Group {
  const p: Piece = { kind, mat, paint, x: 0, y: 0, z: 0, yaw: 0, w: CELL, d: isWall(kind) ? THICK : CELL, up: 0, open: false }, kits = { shell: new Kit(), trim: new Kit(), glass: new Kit() }, g = new Group(); draw(kits, p, [p], () => (kind === 'foundation' ? -0.4 : 0));
  for (const n of ['shell', 'trim'] as const) if (kits[n].triangles) g.add(new Mesh(kits[n].geometry(), material));
  if (kind === 'door') { const h = holeOf(p)!, l = leaf(h.to - h.from, h.y1, 1, doorPaint(p), material); l.position.set(h.from - p.w / 2, 0, -THICK + 0.05); g.add(l); }
  return g;
}
