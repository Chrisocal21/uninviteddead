/** Only while we work on it: `?school=1` puts the school on empty pasture in the southwest of the map, with the real land under it, so it can be looked at before the map reaches as far as its own place. Never in the finished game. */
import type { Layout, Over } from '../land/valley/types';
import type { Site } from './grounds';
import { SCHOOL_AT, SCHOOL_LAWN, SCHOOL_TREES } from './school';

export const TRIAL = import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('school');
/** The real heights round the school, over its terrace, a sample every 0.75 m (USGS 3DEP, public domain). `tests/` is never part of the finished game. */
export const LAND_THERE = { url: '/tests/land/school.dat', x: -1037, z: 785, step: 0.75, across: 281, down: 281 } as const;
/** From the real place to the one on trial, and how high the terrace is there. */
const BY = { x: 421, z: -190 }, TERRACE = 23.5;
export const overThere = (lift: number, soft: number, by = BY): Over => ({ ...LAND_THERE, x: LAND_THERE.x + by.x, z: LAND_THERE.z + by.z, lift, soft });
/** The road that climbs up under it, as the aerial photo and the laser scan show it. */
const ROAD = [[-936.2, 792], [-936.1, 850], [-935.9, 882], [-935.7, 930], [-935.6, 986]] as const;
const HERE_: Site = { piece: 'school', x: SCHOOL_AT.x + BY.x, z: SCHOOL_AT.z + BY.z, yaw: SCHOOL_AT.yaw };
/** `?school=land`: only the land and the road, to measure what the building costs. */
export const SITES: Site[] = TRIAL && new URLSearchParams(location.search).get('school') === 'land' ? [] : [HERE_];
export function onTrial(l: Layout): Layout {
  const at = (off: number) => ROAD.flatMap(([x, z], i) => { const to = ROAD[i + 1], n = to ? Math.ceil((to[1] - z) / 3) : 1; return Array.from({ length: n }, (_, k) => ({ x: x + (to ? ((to[0] - x) * k) / n : 0) + BY.x + off, z: z + (to ? ((to[1] - z) * k) / n : 0) + BY.z })); }), here = HERE_;
  return { ...l, planted: [...(l.planted ?? []), ...SCHOOL_TREES.map((t) => ({ x: t.x + here.x, z: t.z + here.z, size: t.size, fir: true }))], clear: [...(l.clear ?? []), ...SCHOOL_LAWN.map((p) => p.map((q) => ({ x: q.x + here.x, z: q.z + here.z })))], real: { ...l.real!, over: overThere(TERRACE, 16) }, roads: [...(l.roads ?? []), { name: 'the school road', kind: 'paved', half: 3.5, points: at(0) }], walks: [...(l.walks ?? []), { half: 0.8, points: at(4.3), sidewalk: true, curbSide: 1 }] };
}
