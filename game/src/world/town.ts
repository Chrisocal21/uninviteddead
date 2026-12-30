/** Puts the town up: every building on its real outline, in blocks so only the ones in view are drawn, and the two bridges. The fronts are made up. */
import { Group, Mesh } from 'three/webgpu';
import type { Material, PerspectiveCamera } from 'three/webgpu';
import { bridge } from './bridge';
import type { Deck } from './solid';
import type { Bridge } from './square';
import { outsideOf, raise, type Crew, type Site } from './fronts';
import { Kit, blank } from './kit';
import { shade } from '../land/world/shade';
import { Panes } from './panes';
import type { Plot } from './plots';
import type { Piece } from './roadblock';
import type { Part } from './closures';
import { putClosure } from './closuresView';
import type { CarPart } from '../build/strip';
import type { Clutter, Item } from './clutter';
import { drop, during, sinks, wire, type Span } from './junk';
import type { Inside } from './inside';
import { furnishOpen } from './rooms';
import type { TradeName } from './trades';

/** The town is drawn in squares this wide (m), and the fine work on a front only within `NEAR` of you. */
const SQUARE = 160, NEAR = 190;
export type Town = { object: Group; update(camera: PerspectiveCamera): void; /** Something in the streets was taken apart, or that part of a car. */ gone(it: Item, part?: CarPart): void };
/** `open`: the buildings you can go into, by plot, in place of the usual ones. */
export function createTown(plots: Plot[], open: Map<number, Inside>, bridges: { bridge: Bridge; deck: Deck }[], groundAt: (x: number, z: number) => number, worn: Material, glass: Material, /** What each shop is, by plot. */ trades: Map<number, TradeName | null>, extra: Piece[] = [], clutter: Clutter = { items: [], wires: [] }, closed: Part[] = [], /** Drawn by somebody else. */ skip: Set<number> = new Set()): Town {
  const object = new Group(), squares = new Map<string, Crew>(), fine: Mesh[] = [], /** There is little of it: one mesh has all the glass. */ panes = new Panes();
  const pairAt = (x: number, z: number) => { const key = `${Math.floor(x / SQUARE)},${Math.floor(z / SQUARE)}`; return squares.get(key) ?? squares.set(key, { shell: new Kit(), trim: new Kit(), panes }).get(key)!; };
  plots.forEach((q, i) => {
    if (skip.has(i)) return;
    const pair = pairAt(q.p[0].x, q.p[0].z);
    const s = open.get(i), site: Site = { groundAt, clear: (side) => !q.blind.includes(side), trade: trades.get(i) ?? null };
    if (s) { outsideOf(pair, s, q, site); furnishOpen(pair, s, q); } else raise(pair, q, site);
  });
  for (const p of extra) {
    const { shell } = pairAt(p.x, p.z), h = p.y1 - p.y0, wood = p.layer !== 'concrete';
    shell.at(p.x, p.y0, p.z, p.yaw).box(0, 0, 0, p.long, h, p.wide, { layer: p.layer, tint: wood ? [0.5, 0.42, 0.33] : [0.8, 0.79, 0.75] });
    if (wood) for (const y of [0.02, h - 0.1]) shell.box(0, y, 0, p.long + 0.05, 0.1, p.wide + 0.05, { layer: 'wood', tint: [0.42, 0.35, 0.28] }); // battens
    else shell.box(0, 0, 0, p.long, 0.32, p.wide + 0.22, { layer: p.layer, tint: [0.72, 0.71, 0.67] }); // a wider foot
  }
  for (const p of closed) putClosure(pairAt(p.x, p.z).shell, p);
  for (const { bridge: b, deck } of bridges) bridge(pairAt((b.a.x + b.b.x) / 2, (b.a.z + b.b.z) / 2).shell, b, deck, groundAt);
  /** Where each thing in the streets is in the meshes, so it can be taken out of them. */
  const lies = new Map<Item, { pair: Crew; all: Span; parts: Record<CarPart, Span> | null; points: [number, number, number, number] }>(), meshes = new Map<Kit, Mesh>();
  for (const it of clutter.items) { const pair = pairAt(it.x, it.z), a = pair.shell.points, c = pair.trim.points; let parts: Record<CarPart, Span> | null = null; const all = during(pair, () => { parts = drop(pair, it, groundAt); }); lies.set(it, { pair, all, parts, points: [a, pair.shell.points, c, pair.trim.points] }); }
  for (const [a, b] of clutter.wires) wire(pairAt(a.x, a.z), a, b, groundAt);
  object.name = 'town';
  if (panes.triangles) { const m = new Mesh(panes.geometry(), glass); m.name = 'panes'; m.castShadow = m.receiveShadow = true; object.add(m); }
  // the walls are drawn square by square, but they throw one shadow together: that is one drawing for each layer of shadow, and not one for every square
  const starts = new Map<Kit, [number, number]>(), dark = shade(Kit.shapes([...squares.values()].map((q) => q.shell), starts), 'buildings shade'); object.add(dark);
  for (const { shell, trim } of squares.values()) for (const kit of [shell, trim]) {
    if (!kit.triangles) continue;
    const m = new Mesh(kit.geometry(), worn);
    m.name = kit === shell ? 'buildings' : 'trim';
    m.receiveShadow = true; meshes.set(kit, m);
    if (kit === trim) fine.push(m);
    object.add(m);
  }
  return {
    object,
    gone(it, part) {
      const l = lies.get(it), span = part ? l?.parts?.[part] : l?.all; if (!l || !span) return; const big = meshes.get(l.pair.shell), small = meshes.get(l.pair.trim);
      const [at, third] = starts.get(l.pair.shell)!; blank(dark.geometry, third + span.shell[0], third + span.shell[1]);
      if (big) blank(big.geometry, ...span.shell); if (small) blank(small.geometry, ...span.trim); if (part !== 'wheels') return;
      const [a, b, c, d] = l.points, low = sinks(it); for (const [m, from, to] of [[big, a, b], [small, c, d], [dark, at + a, at + b]] as const) { const p = m?.geometry.getAttribute('position'); if (!p) continue; for (let i = from; i < to; i++) p.setY(i, p.getY(i) - low); p.needsUpdate = true; }
    },
    update({ position: p }) { for (const m of fine) { const s = m.geometry.boundingSphere!; m.visible = p.distanceTo(s.center) < s.radius + NEAR; } },
  };
}
