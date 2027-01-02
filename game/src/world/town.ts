/** Puts the town up: every building on its real outline, in blocks so only the ones in view are drawn, and the two bridges. The fronts are made up. */
import { Group, Mesh } from 'three/webgpu';
import type { BufferGeometry, Material, PerspectiveCamera, Texture } from 'three/webgpu';
import { bridge } from './bridge';
import type { Deck } from './solid';
import type { Bridge } from './square';
import { outsideOf, raise, type Crew, type Site } from './fronts';
import { Kit, blank } from './kit';
import { letGo } from '../land/render/handed';
import { stretch } from '../land/render/parts';
import { shade } from '../land/world/shade';
import { Panes } from './panes';
import { home } from './homesView';
import { own } from './ownView';
import { ruin } from './ruinView';
import { doorless, type Plot } from './plots';
import type { Piece } from './roadblock';
import type { Part } from './closures';
import { putClosure } from './closuresView';
import type { CarPart } from '../build/strip';
import type { Clutter, Item } from './clutter';
import { createCars } from './cars/carsView';
import { drop, during, wire, type Span } from './junk';
import type { Inside } from './inside';
import { putLeft } from './leftView';
import type { Stoop } from './stoops';
import { furnishOpen } from './rooms';
import type { TradeName } from './trades';
import { town, type Years } from './age';
import { ARM, UPRIGHT, leansOf, strandOf } from './askew';
import { canvasOf, shaftOf, type Canvases } from './canvas';

/** The town is drawn in squares this wide (m), and the fine work on a front only within `NEAR` of you. */
const SQUARE = 160, /** So many squares to a side throw their shadow together. */ LOT = 2, /** A lot is drawn square by square when it is within this (m). */ APART = 120, NEAR = 190, /** And single boards within this. */ CLOSE = 42;
export type Town = { object: Group; /** Nobody asks any more where its walls are bare: what it was drawn with can go. */ settled(): void; /** The round map has its copy: what the graphics chip has is let go of here. */ handed(): void; /** The steps in front of its doors. */ stoops: readonly Stoop[]; update(camera: PerspectiveCamera): void; /** Something in the streets was taken apart, or that part of a car. */ gone(it: Item, part?: CarPart): void };
/** `open`: the buildings you can go into, by plot, in place of the usual ones. */
export function createTown(plots: Plot[], open: Map<number, Inside>, bridges: { bridge: Bridge; deck: Deck }[], groundAt: (x: number, z: number) => number, worn: Material, glass: Material, /** What each shop is, by plot. */ trades: Map<number, TradeName | null>, extra: Piece[] = [], clutter: Clutter = { items: [], wires: [] }, closed: Part[] = [], /** Drawn by somebody else. */ skip: Set<number> = new Set(), /** Blotches and streaks, for the parked cars. None: there are none. */ weather: Texture | null = null, /** How old each building is. */ years: Years[] = [], /** Gets where the walls of each building are bare, for what people wrote on them. */ canvases: Canvases | null = null, /** Big things built round their own middle, that stand at no plot. */ raised: readonly ((pairAt: (x: number, z: number) => Crew) => void)[] = []): Town {
  const object = new Group(), squares = new Map<string, Crew>(), fine: { m: Mesh; near: number }[] = [], /** There is little of it: one mesh has all the glass. */ panes = new Panes(), stoops: Stoop[] = [];
  const pairAt = (x: number, z: number) => { const key = `${Math.floor(x / SQUARE)},${Math.floor(z / SQUARE)}`; return squares.get(key) ?? squares.set(key, { shell: new Kit(), trim: new Kit(), panes, stoops }).get(key)!; };
  plots.forEach((q, i) => {
    if (skip.has(i)) return;
    const pair = pairAt(q.p[0].x, q.p[0].z); pair.shell.age = pair.trim.age = years[i]?.age ?? town.age; pair.years = years[i]; pair.groundAt = groundAt;
    const s = open.get(i), site: Site = { groundAt, clear: (side) => !q.blind.includes(side), trade: trades.get(i) ?? null };
    const gone = years[i]?.gone, since = panes.sheets, drawn = during(pair, () => { if (s) { outsideOf(pair, s, q, site); furnishOpen(pair, s, q); } else if (gone) ruin(pair, q, gone, groundAt); else if (q.home) home(pair, q, site); else if (q.own) own(pair, q, site); else raise(pair, q, site); }); if (!gone && !doorless(q, groundAt)) canvases?.walls.set(i, canvasOf(pair, drawn, q, s ?? null, since));
    pair.shell.age = pair.trim.age = town.age;
  });
  for (const p of extra) {
    const { shell } = pairAt(p.x, p.z), h = p.y1 - p.y0, wood = p.layer !== 'concrete';
    shell.at(p.x, p.y0, p.z, p.yaw).box(0, 0, 0, p.long, h, p.wide, { layer: p.layer, tint: wood ? [0.5, 0.42, 0.33] : [0.8, 0.79, 0.75] });
    if (wood) for (const y of [0.02, h - 0.1]) shell.box(0, y, 0, p.long + 0.05, 0.1, p.wide + 0.05, { layer: 'wood', tint: [0.42, 0.35, 0.28] }); // battens
    else shell.box(0, 0, 0, p.long, 0.32, p.wide + 0.22, { layer: p.layer, tint: [0.72, 0.71, 0.67] }); // a wider foot
  }
  for (const p of closed) putClosure(pairAt(p.x, p.z).shell, p);
  for (const put of raised) put(pairAt);
  for (const { bridge: b, deck } of bridges) bridge(pairAt((b.a.x + b.b.x) / 2, (b.a.z + b.b.z) / 2).shell, b, deck, groundAt);
  /** Where each thing in the streets is in the meshes, so it can be taken out of them. */
  const lies = new Map<Item, { pair: Crew; all: Span }>(), meshes = new Map<Kit, Mesh>(), leans = leansOf(clutter.items, plots, town.age), leanOf = (it: Item) => leans.get(it) ?? UPRIGHT;
  for (const it of clutter.items) if (!it.look || it.kind === 'ambulance') { const pair = pairAt(it.x, it.z); lies.set(it, { pair, all: during(pair, () => drop(pair, it, groundAt, leanOf(it))) }); }
  if (canvases) for (const [it, l] of lies) if (it.kind === 'pole') { const s = shaftOf(l.pair.shell, l.all); if (s) canvases.poles.push(s); }
  const cars = weather && createCars(new Map(clutter.items.flatMap((it) => (it.look ? [[it, it.look] as const] : []))), groundAt, weather); if (cars) object.add(cars.object);
  for (const d of clutter.left ?? []) putLeft(pairAt(d.x, d.z), d, groundAt);
  for (const [a, b] of clutter.wires) wire(pairAt(a.x, a.z), a, b, groundAt, [leanOf(a), leanOf(b)], ARM.map((_, k) => strandOf(a, b, k, plots, town.age)));
  clutter.more?.(pairAt, groundAt);
  object.name = 'town';
  if (panes.triangles) { const m = new Mesh(panes.geometry(), glass); m.name = 'panes'; m.castShadow = m.receiveShadow = true; object.add(m); }
  // All walls are one shape, and each mesh draws a stretch of it. Near you that is a square, so what is beside you is left out; far off a whole lot at once. A lot throws its shadow in one drawing as well.
  const starts = new Map<Kit, [number, number]>(), lots = new Map<string, Kit[]>(); for (const [key, { shell }] of squares) { if (!shell.triangles) continue; const lot = key.split(',').map((n) => Math.floor(+n / LOT)).join(); lots.set(lot, [...(lots.get(lot) ?? []), shell]); }
  const all = Kit.shapes([...lots.values()].flat(), starts), walls: { far: Mesh; squares: Mesh[] }[] = [], wall = (g: BufferGeometry) => { const m = new Mesh(g, worn); m.name = 'buildings'; m.receiveShadow = true; object.add(m); return m; };
  for (const l of lots.values()) {
    const from = starts.get(l[0])![1], g = stretch(all, from, l.reduce((n, k) => n + k.triangles * 3, 0)); object.add(shade(g, 'buildings shade'));
    const far = wall(g), near = l.length > 1 ? l.map((k) => wall(stretch(all, starts.get(k)![1], k.triangles * 3))) : []; for (const m of near) m.visible = false; walls.push({ far, squares: near });
  }
  for (const { trim, close } of squares.values()) for (const kit of [trim, close]) {
    if (!kit?.triangles) continue;
    const m = new Mesh(kit.geometry(), worn); m.name = kit === trim ? 'trim' : 'boards'; m.receiveShadow = true; meshes.set(kit, m); fine.push({ m, near: kit === trim ? NEAR : CLOSE }); object.add(m);
  }
  return {
    object, stoops,
    settled() { for (const { shell, trim, close } of squares.values()) for (const kit of [shell, trim, close]) kit?.done(); },
    handed() { object.traverse((o) => { if (o instanceof Mesh && /^(buildings|trim|boards|cars \w+)$/.test(o.name)) letGo(o.geometry, { keep: /^(cars|buildings)/.test(o.name) ? ['position'] : [] }); }); /* a car without wheels lies lower, and the shade tells the rain where the roofs are */ },
    gone(it, part) {
      if (it.look) return cars?.gone(it, part);
      const l = lies.get(it); if (!l) return; const { pair, all: span } = l, small = meshes.get(pair.trim), [, third] = starts.get(pair.shell) ?? [0, 0];
      all.index!.addUpdateRange(third + span.shell[0], span.shell[1] - span.shell[0]); blank(all, third + span.shell[0], third + span.shell[1]); if (small) blank(small.geometry, ...span.trim);
    },
    update({ position: p }) { cars?.update({ position: p }); for (const { m, near } of fine) { const s = m.geometry.boundingSphere!; m.visible = p.distanceTo(s.center) < s.radius + near; } for (const { far, squares } of walls) if (squares.length) { const s = far.geometry.boundingSphere!, near = p.distanceTo(s.center) < s.radius + APART; far.visible = !near; for (const m of squares) m.visible = near; } },
  };
}
