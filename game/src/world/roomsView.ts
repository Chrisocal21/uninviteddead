/** Draws what is in the rooms you can go into, and only near you: a building is put together a little at a time as you walk up to it, and thrown away when you are long gone. */
import { Group, Mesh, type Material } from 'three/webgpu';
import type { Block, Inside } from './inside';
import { Kit, blank } from './kit';
import { nearRoom } from './rooms';
import type { Shapes } from './things';

/** How far off (m) the big things in a building show, and the small ones. It is put together from `MAKE`, and thrown away beyond `DROP`. */
const BIG = 48, SMALL = 28, MAKE = 62, DROP = 130;
/** How much of a frame that may take (ms): from far off, and right in front of it. */
const SLICE = 2, HURRY = 7, CLOSE = 14;
/** Where in the two meshes a thing on the floor is, with what lies on it: from and to in the big one, and in the small one. */
type Spans = Map<Block, [number, number, number, number][]>;
type Room = { s: Inside; seed: number; far: number; making: { shell: Kit; trim: Kit; work: Generator<Block | null>; spans: Spans } | null; done: { big: Mesh | null; small: Mesh | null; spans: Spans } | null };
export type Rooms = { object: Group; /** Puts together everything near this spot at once. */ fill(at: { x: number; z: number }): void; update(at: { x: number; z: number }): void; /** Somebody took this one apart: it goes, with what lay on it. */ gone(b: Block): void };

/** `all`: every room there is, each with its luck. */
export function createRooms(all: { s: Inside; seed: number }[], worn: Material, shapes: Shapes): Rooms {
  const object = new Group(), rooms: Room[] = all.map((r) => ({ ...r, far: Infinity, making: null, done: null })); object.name = 'rooms';
  const measure = (at: { x: number; z: number }) => { for (const r of rooms) { const { x, d } = r.s.into(at.x, at.z); r.far = Math.hypot(Math.max(0, -x, x - r.s.W), Math.max(0, -d, d - r.s.D)); } };
  const mesh = (k: Kit) => { if (!k.triangles) return null; const m = new Mesh(k.geometry(), worn); m.name = 'room'; m.receiveShadow = true; m.matrixAutoUpdate = false; object.add(m); return m; };
  /** Goes on with one until `until`. True when it is finished. */
  const work = (r: Room, until: number) => {
    if (!r.making) { const shell = new Kit(), trim = new Kit(); r.making = { shell, trim, work: nearRoom({ shell, trim }, r.s, r.seed, shapes), spans: new Map() }; }
    const { shell, trim, work, spans } = r.making;
    do {
      const a = shell.thirds, c = trim.thirds, { done, value } = work.next(); if (done) { r.making = null; r.done = { big: mesh(shell), small: mesh(trim), spans }; return true; }
      if (value) (spans.get(value) ?? spans.set(value, []).get(value)!).push([a, shell.thirds, c, trim.thirds]);
    } while (performance.now() < until);
    return false;
  };
  const show = () => { for (const { done, far } of rooms) { if (done?.big) done.big.visible = far < BIG; if (done?.small) done.small.visible = far < SMALL; } };
  return {
    object,
    gone(b) {
      const r = rooms.find((q) => q.s.blocks.includes(b)); if (!r) return; r.making = null; if (!r.done) return; // the next one is made without it
      for (const [a, c, d, e] of r.done.spans.get(b) ?? []) { if (r.done.big) blank(r.done.big.geometry, a, c); if (r.done.small) blank(r.done.small.geometry, d, e); }
    },
    fill(at) { measure(at); for (const r of rooms) if (!r.done && r.far < MAKE) work(r, Infinity); show(); },
    update(at) {
      measure(at); let next: Room | null = null;
      for (const r of rooms) {
        if (r.far > DROP) { r.making = null; if (r.done) { for (const m of [r.done.big, r.done.small]) if (m) { object.remove(m); m.geometry.dispose(); } r.done = null; } }
        else if (!r.done && r.far < MAKE && (!next || r.far < next.far)) next = r;
      }
      if (next) work(next, performance.now() + (next.far < CLOSE ? HURRY : SLICE)); show();
    },
  };
}
