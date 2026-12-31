/** What belongs to a truck, in rows for two players: where it was parked, its doors, its parts, and what is in it and on it. Whoever changes any of it, it is so for both. Pure rules. */
import { things, thingsOf } from '../net/msg';
import { ROOF, type Car } from '../save/save';
import { FURTHEST } from '../world/places';
import type { Row } from '../world/shared';
import { FLEET } from './aboard';
import { CELLS, restow, type Stowed } from './bed';
import { PANELS, type Opened, type Pose } from './car';
import { tuck } from './glovebox';
import { SLOTS, partsOf, type Rig } from './parts';

/** `rest`: where it was parked last. While somebody drives, their own packets say where it is. */
export type Has = { car: Car; opened: Opened; rest: Pose };
const mm = (v: number) => Math.round(v * 1000) / 1000;
export function* carRows(i: number, { car, opened, rest }: Has): IterableIterator<[string, Row]> {
  yield [`car:${i}`, [mm(rest.x), mm(rest.z), mm(rest.yaw), PANELS.reduce((n, p, k) => n | (Number(opened[p]) << k), 0), car.wired ? 1 : 0]];
  yield [`rig:${i}`, [...SLOTS.map((s) => car.parts[s] ?? ''), car.hood ? [car.hood.kind, car.hood.size, car.hood.buck ? 1 : 0] : 0, things(car.roof)]];
  yield [`glove:${i}`, [things(car.box)]];
  for (const l of car.bed) yield [`load:${i}:${l.at}`, 'game' in l ? ['game', l.game.kind, l.game.size, l.game.buck ? 1 : 0] : 'roll' in l ? ['roll'] : [l.box, things(l.stacks)]];
}
export type CarNews = { is: 'car'; rest: Pose; opened: Opened; wired: boolean } | { is: 'rig'; rig: Rig } | { is: 'glove'; box: Car['box'] } | { is: 'load'; load: Stowed };
/** Which truck, and which place in its bed, or null if it is not about a truck. */
const NAME = /^(car|rig|glove|load):(\d{1,2})(?::(\d{1,2}))?$/;
const nameOf = (key: string) => { const m = NAME.exec(key), i = Number(m?.[2]), at = m?.[3] === undefined ? null : Number(m[3]); return m && i < FLEET && (m[1] === 'load' ? at !== null && at < CELLS : at === null) ? { kind: m[1] as CarNews['is'], i, at } : null; };
export const aboutCar = (key: string) => nameOf(key) !== null;
/** What a row that came in stands for, or null if it makes no sense. */
export function carFound(key: string, row: NonNullable<Row>): CarNews | null {
  const n = nameOf(key); if (!n) return null; const list = (v: unknown) => thingsOf(Array.isArray(v) ? v : []);
  if (n.kind === 'car') { const [x, z, yaw, bits, wired] = row as number[]; return row.length === 5 && row.every((v) => typeof v === 'number' && Number.isFinite(v)) && Math.abs(x) <= FURTHEST && Math.abs(z) <= FURTHEST ? { is: 'car', rest: { x, z, yaw }, opened: Object.fromEntries(PANELS.map((p, k) => [p, !!(bits & (1 << k))])) as Opened, wired: wired === 1 } : null; }
  if (n.kind === 'rig') { const parts = partsOf(Object.fromEntries(SLOTS.map((s, k) => [s, row[k]]))), roof: Car['roof'] = [], g = row[3]; if (parts.roof) for (const k of list(row[4])) tuck(roof, k, ROOF); return { is: 'rig', rig: { parts, roof, hood: parts.hood && Array.isArray(g) ? animal(g) : null } }; }
  if (n.kind === 'glove') { const box: Car['box'] = []; for (const k of list(row[0])) tuck(box, k); return { is: 'glove', box }; }
  const [what, a, b, c] = row, [load] = restow([{ ...(what === 'game' ? { game: { kind: a, size: b, buck: c === 1 } } : what === 'roll' ? { roll: true } : { box: what, stacks: a }), at: n.at }], list); return load ? { is: 'load', load: { ...load, at: n.at! } } : null;
}
const animal = ([kind, size, buck]: unknown[]) => { const [l] = restow([{ game: { kind, size, buck: buck === 1 }, at: 0 }], () => []); return l && 'game' in l ? l.game : null; };
/** Makes it so with the truck it is about. Which one that was, or null if there is none. `news`: null for something that is no longer in the bed. */
export function carTold(all: readonly Has[], key: string, news: CarNews | null): number | null {
  const n = nameOf(key), t = n && all[n.i]; if (!n || !t) return null; const { car } = t;
  if (n.kind === 'load') { car.bed = car.bed.filter((l) => l.at !== n.at); if (news?.is === 'load') car.bed.push(news.load); return n.i; }
  if (!news) return null; if (news.is === 'car') { t.rest = news.rest; Object.assign(t.opened, news.opened); car.wired = news.wired; } else if (news.is === 'rig') Object.assign(car, news.rig); else if (news.is === 'glove') car.box.splice(0, Infinity, ...news.box); return n.i;
}
