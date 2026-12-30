/** Draws what is in an open fridge. Only the ones near you that stand open are looked at. */
import { Group, Object3D, Vector3 } from 'three/webgpu';
import type { ItemId, Stack } from '../loot/loot';
import type { Block } from './inside';
import type { Furniture } from './furnitureView';
import { MOVES } from './furniture';
import { lying } from './campsite';
import { shown } from './chest';
import { LARDER, ROOMS, keepsCold, roomFor, shelve, type Room } from './larder';

/** How far off you still see it (m), and how often what is in there is looked at again (s). */
const FAR = 20, AGAIN = 0.3;
const DRAWER = MOVES.fridge!.crisper_drawer;
export type Larder = { object: Group; update(eye: { x: number; y: number; z: number }, dt: number): void };
export function createLarder(fridges: Block[], furniture: Furniture, things: Map<ItemId, Object3D>, stock: (b: Block) => readonly Stack[]): Larder {
  const object = new Group(), at = new Vector3(); object.name = 'larder'; let clock = 0;
  const all = fridges.flatMap((block) => {
    const place = furniture.place(block); if (!place) return []; const g = new Group(); g.matrixAutoUpdate = false; g.matrix.copy(place); g.visible = false; object.add(g);
    const rooms = Object.fromEntries(ROOMS.map((r) => { const q = new Group(); g.add(q); return [r, q]; })) as Record<Room, Group>, p = at.setFromMatrixPosition(place); return [{ block, g, rooms, x: p.x, y: p.y, z: p.z, pull: DRAWER.shift![2] * (furniture.tight(block) ? DRAWER.tight! : 1), key: '' }];
  });
  return {
    object,
    update(eye, dt) {
      clock += dt; const look = clock > AGAIN; if (look) clock = 0;
      for (const f of all) {
        const near = !f.block.gone && Math.hypot(f.x - eye.x, f.y - eye.y, f.z - eye.z) < FAR; let any = false;
        for (const r of ROOMS) { const k = near ? furniture.how(f.block, LARDER[r].move) : 0; f.rooms[r].visible = k > 0; any ||= k > 0; if (r === 'drawer') f.rooms[r].position.z = f.pull * k; }
        const first = any && !f.g.visible; f.g.visible = any; if (!any || !(look || first)) continue;
        const stacks = stock(f.block).filter((s) => keepsCold(s.id) && things.has(s.id)), key = JSON.stringify(stacks); if (key === f.key) continue; f.key = key;
        for (const r of ROOMS) {
          const laid = stacks.filter((s) => roomFor(s.id) === r).flatMap((s) => Array.from({ length: shown(s) }, () => lying(things.get(s.id)!, s.id))), into = f.rooms[r]; into.clear();
          shelve(laid.map((l) => l.size), r).forEach((p, i) => { if (!p) return; const o = laid[i].object; o.position.set(p.x, p.y, p.z); o.traverse((m) => { m.receiveShadow = true; }); into.add(o); });
        }
      }
    },
  };
}
