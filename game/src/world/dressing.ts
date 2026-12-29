/** What dresses the rooms you can go into: which models stand where. Pure rules, no drawing. What stands on the floor is laid out in `plans.ts`, so nobody walks through it. */
import type { Block, Inside } from './inside';

export const MODELS = ['potted_plant', 'chair_lounge', 'cardboard_box', 'drum_blue', 'drum_green', 'tire_stack', 'desk_lamp', 'boombox', 'wall_clock', 'dartboard', 'toolbox_metal', 'bench_vice'] as const;
export type Model = (typeof MODELS)[number];
/** In the building's own frame, `y` over the floor. `yaw` 0 faces the street. `size`: against the model's own. `flat`: hangs with its back to the wall. */
export type Dressed = { what: Model; x: number; d: number; y: number; yaw: number; size?: number; flat?: boolean };

const FACING = { 'd-': 0, 'd+': Math.PI, 'x+': Math.PI / 2, 'x-': -Math.PI / 2 } as const;
const facing = (b: Block) => FACING[b.to ?? (b.d1 - b.d0 > b.x1 - b.x0 ? 'x+' : 'd-')];
/** The first wall across the building, from floor to ceiling, in its pieces from left to right. */
export function partition(s: Inside): Block[] {
  const all = s.blocks.filter((b) => b.what === 'inner' && b.y0 === 0 && b.d1 - b.d0 < 0.2), first = Math.min(...all.map((b) => b.d0));
  return all.filter((b) => b.d0 === first).sort((a, b) => a.x0 - b.x0);
}

export function dress(s: Inside): Dressed[] {
  const out: Dressed[] = [], seed = Math.abs(Math.round(s.front.a.x * 7 + s.front.a.z * 13)); let drums = 0;
  /** On top of `b`: `u` along it (0 to 1), in the middle from front to back. */
  const on = (b: Block, what: Model, u: number, turn = 0, size?: number) => { const deep = b.d1 - b.d0 > b.x1 - b.x0; out.push({ what, x: deep ? (b.x0 + b.x1) / 2 : b.x0 + (b.x1 - b.x0) * u, d: deep ? b.d0 + (b.d1 - b.d0) * u : (b.d0 + b.d1) / 2, y: b.y1, yaw: facing(b) + turn, size }); };
  for (const b of s.blocks) {
    const mid = { x: (b.x0 + b.x1) / 2, d: (b.d0 + b.d1) / 2, y: b.y0 }, any = ((seed + Math.round(b.d0 * 10)) % 7) - 3;
    if (b.what === 'plant') out.push({ what: 'potted_plant', ...mid, yaw: any, size: 0.8 });
    else if (b.what === 'chair') out.push({ what: 'chair_lounge', ...mid, yaw: facing(b) + 0.12, size: 0.86 });
    else if (b.what === 'boxes') out.push({ what: 'cardboard_box', ...mid, yaw: any * 0.03 });
    else if (b.what === 'drum') out.push({ what: drums++ % 2 ? 'drum_green' : 'drum_blue', ...mid, yaw: any, size: 0.95 });
    else if (b.what === 'tires') out.push({ what: 'tire_stack', ...mid, yaw: any });
    else if (b.what === 'dresser') on(b, seed % 2 ? 'boombox' : 'desk_lamp', 0.5, 0, seed % 2 ? 0.75 : 0.6);
    else if (b.what === 'desk') on(b, 'desk_lamp', 0.86, 0.3, 0.6);
    else if (b.what === 'bench' && b.y1 > 0.8) { on(b, 'toolbox_metal', 0.3, 0.2); if (s.plan === 'workshop') on(b, 'bench_vice', 0.92); }
    else if (b.what === 'counter' && s.plan === 'diner' && b.spot === 'till') on(b, 'boombox', 0.12, Math.PI, 0.75);
  }
  const [wall] = partition(s), back = s.D - 0.22;
  if (s.plan === 'house') { // in the kitchen, on the wall across from the cupboards
    const side = s.blocks.filter((b) => b.what === 'inner' && b.y0 === 0 && b.x1 - b.x0 < 0.2 && b.d1 - b.d0 > 1).sort((a, b) => a.x0 - b.x0)[0];
    if (side) out.push({ what: 'wall_clock', x: side.x0, d: (side.d0 + side.d1) / 2, y: 1.8, yaw: FACING['x-'], flat: true });
  } else if (wall) out.push({ what: 'wall_clock', x: s.plan === 'diner' ? s.W / 2 : (wall.x0 + wall.x1) / 2, d: wall.d0, y: s.plan === 'diner' ? 2.55 : 2.2, yaw: 0, flat: true });
  if (s.plan === 'workshop') out.push({ what: 'dartboard', x: s.W / 2, d: back, y: 1.75, yaw: 0, flat: true });
  return out;
}
