/** Only while we work on it: `?school=1` puts the school on empty pasture in the southwest of the map, with the real land under it, so it can be looked at before the map reaches as far as its own place. Never in the finished game. */
import type { Layout, Over } from '../land/valley/types';
import type { Site } from './grounds';
import { SCHOOL_AT } from './school';

export const TRIAL = import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('school');
/** The real heights round the school, over its terrace, a sample every 0.75 m (USGS 3DEP, public domain). `tests/` is never part of the finished game. */
export const LAND_THERE = { url: '/tests/land/school.dat', x: -1037, z: 785, step: 0.75, across: 281, down: 281 } as const;
/** From the real place to the one on trial, and how high the terrace is there. */
const BY = { x: 421, z: -190 }, TERRACE = 23.5;
export const overThere = (lift: number, soft: number, by = BY): Over => ({ ...LAND_THERE, x: LAND_THERE.x + by.x, z: LAND_THERE.z + by.z, lift, soft });
/** The road that climbs up under it, as the aerial photo shows it. */
const ROAD = [[-937.2, 792], [-937.1, 850], [-936.9, 882], [-936.7, 930], [-936.6, 986]] as const;
export const SITES: Site[] = [{ piece: 'school', x: SCHOOL_AT.x + BY.x, z: SCHOOL_AT.z + BY.z, yaw: SCHOOL_AT.yaw }];
export function onTrial(l: Layout): Layout {
  const at = (off: number) => ROAD.map(([x, z]) => ({ x: x + BY.x + off, z: z + BY.z }));
  return { ...l, real: { ...l.real!, over: overThere(TERRACE, 16) }, roads: [...(l.roads ?? []), { name: 'the school road', kind: 'paved', half: 3.5, paint: 1, points: at(0) }], walks: [...(l.walks ?? []), { half: 0.9, points: at(4.4), sidewalk: true, curbSide: 1 }] };
}
