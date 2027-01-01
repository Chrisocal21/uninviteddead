import { OURS } from '../world/names';
import { TOWNS } from '../world/places';

/** The whole territory on the map: what is built, where the game could grow, and how the map is looked at. Pure rules, no page. The land files are made by `tools/map/region.py`. */
export const REGION = { base: '/assets/map/', /** Metres from the middle of the first square; z is south. */ west: -135000, east: 115000, north: -48000, south: 78000, /** Heights across and down. */ grid: [751, 379] as const, /** Out to here the land is drawn much finer (m from the middle), and how far its picture reaches. */ near: 12000, nearPicture: 13000 };
/** Metres across what you can walk around Concrete today, and how far that land could go. */
export const BUILT = TOWNS.concrete.size, NEXT = 8000;
/** `r`: how far out it reaches (m). `gate`: where the road into it is closed. `later`: further off, only an idea. */
export type Area = { name: string; what: string; x: number; z: number; r: number; gate?: [x: number, z: number]; /** You can go there, and how. */ open?: string; later?: true };
export const AREAS: readonly Area[] = [
  { name: `Around ${OURS.Concrete}`, what: `The first to grow: the same land, 8 km across instead of ${(BUILT / 1000).toFixed(1)}.`, x: 0, z: 0, r: NEXT / 2 },
  { name: OURS['Baker Lake'], what: 'A dam, a long lake, campgrounds and fishing.', x: 6800, z: -19600, r: 9000, gate: [4000, -11000] },
  { name: OURS.Rockport, what: 'Old forest where the rivers meet, and eagles in winter.', x: 11000, z: 5600, r: 4500, open: `Open. Take the highway east out of ${OURS.Concrete}.` },
  { name: OURS.Marblemount, what: 'The last small town before the mountains.', x: 22600, z: 1100, r: 5000, gate: [18242, 3616] },
  { name: `The Dams and ${OURS['Ross Lake']}`, what: 'Power stations, tunnels and high mountains.', x: 47100, z: -23200, r: 12000, gate: [36901, -16819] },
  { name: OURS.Darrington, what: 'A logging town deep in the mountains.', x: 11100, z: 31500, r: 7000, gate: [14576, 25261] },
  { name: OURS.Hamilton, what: 'A small town on the river.', x: -17800, z: 2200, r: 3500, gate: [-14107, 1842] },
  { name: OURS.Lyman, what: 'A small town on the river.', x: -23300, z: 2000, r: 3000, gate: [-20243, 1381] },
  { name: OURS['Sedro-Woolley'], what: 'A bigger town: more to find, and more of the dead.', x: -36100, z: 4500, r: 5500, gate: [-31134, 1766] },
  { name: OURS['Mount Vernon'], what: 'The interstate, levees, farms, and two towns side by side.', x: -43400, z: 11100, r: 6500, gate: [-36746, 11037] },
  { name: OURS.Anacortes, what: 'An island with a harbor, ferries and boats. Few bridges lead in.', x: -64500, z: 7400, r: 8500, gate: [-56215, 10261] },
  { name: OURS['Deception Pass'], what: 'A high steel bridge over fast water.', x: -66300, z: 16300, r: 3500, gate: [-64054, 13416] },
  { name: OURS['Whidbey Island'], what: 'A long island with an old coastal fort.', x: -68800, z: 36300, r: 11000, gate: [-65332, 25662], later: true },
  { name: OURS['Camano Island'], what: 'Quiet beaches, and one road in.', x: -55400, z: 39600, r: 6500, gate: [-51991, 33814], later: true },
  { name: OURS.Arlington, what: 'A town where two rivers meet.', x: -27500, z: 39300, r: 6000, gate: [-23620, 34508], later: true },
  { name: OURS.Marysville, what: 'The edge of the city.', x: -30300, z: 53800, r: 5500, gate: [-26425, 49653], later: true },
  { name: OURS.Everett, what: 'A port city: the most of everything, and the most of the dead.', x: -33200, z: 64400, r: 6000, gate: [-31029, 58533], later: true },
];

/** What the map is looking at, from how far (m), turned and tilted how much (radians; more is steeper). */
export type View = { x: number; z: number; far: number; yaw: number; pitch: number };
export const FARS = [260, 185000] as const, PITCH = [0.3, 1.45] as const;
export const ALL: View = { x: -12000, z: 17000, far: 182000, yaw: 0, pitch: 0.85 };
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Kept over the land. */
export const kept = (v: View): View => ({ x: clamp(v.x, REGION.west, REGION.east), z: clamp(v.z, REGION.north, REGION.south), far: clamp(v.far, ...FARS), yaw: v.yaw, pitch: clamp(v.pitch, ...PITCH) });
/** Slid over the land, by parts of the window's height, right and down as you see it. */
export const slid = (v: View, right: number, down: number): View => { const m = v.far * 0.62, c = Math.cos(v.yaw), s = Math.sin(v.yaw), d = down / Math.sin(Math.max(0.6, v.pitch)); return kept({ ...v, x: v.x + (right * c + d * s) * m, z: v.z + (-right * s + d * c) * m }); };
/** From where you are to where you want to be, a bit each frame. Turns the short way round. */
export function glide(a: View, b: View, k: number): View { const m = (p: number, q: number) => p + (q - p) * k, turn = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)); return { x: m(a.x, b.x), z: m(a.z, b.z), far: Math.exp(m(Math.log(a.far), Math.log(b.far))), yaw: a.yaw + turn * k, pitch: m(a.pitch, b.pitch) }; }
/** Mountains are drawn taller from far away, where they would look flat. */
export const tall = (far: number) => { const k = clamp(Math.log(far / 5000) / Math.log(14), 0, 1); return 1 + 1.1 * k * k * (3 - 2 * k); };
/** Far enough in to see an area whole. */
export const over = (a: Area): View => ({ x: a.x, z: a.z, far: a.r * 4, yaw: 0, pitch: 0.6 });
/** Where a road leaves a square of land: one spot for each, however many lanes or pieces it has there. Not the ones that are `open`. */
export function roadEnds(roads: readonly { points: readonly { x: number; z: number }[]; kind?: string }[], size: number, open: readonly { x: number; z: number }[] = []): [number, number][] {
  const out: [number, number][] = [], e = size / 2 - 14;
  for (const r of roads) if (r.kind !== 'track') for (const p of [r.points[0], r.points[r.points.length - 1]]) if (Math.max(Math.abs(p.x), Math.abs(p.z)) > e && !out.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 130) && !open.some((g) => Math.hypot(g.x - p.x, g.z - p.z) < 60)) out.push([clamp(p.x, -e, e), clamp(p.z, -e, e)]);
  return out;
}
