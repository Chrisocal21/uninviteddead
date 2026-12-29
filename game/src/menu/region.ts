/** The land far around, and where the game could grow. Ideas, not promises: only the first square is built. Pure data, no page. The picture is made by `tools/map/region.py`. */
export const REGION = { src: '/assets/map/region.webp', /** Metres from the middle of the first square; z is south. */ west: -135000, east: 115000, north: -48000, south: 78000 };
/** Metres across what you can walk today, and how far the land around town could go. */
export const BUILT = 1600, NEXT = 8000;
/** `r`: how far out it reaches (m). */
export type Area = { name: string; what: string; x: number; z: number; r: number; /** Its name goes over it, not under. */ up?: true };
export const AREAS: readonly Area[] = [
  { name: 'Around Concrete', what: 'The first to grow: the same land, 8 km across instead of 1.6. You walk or drive straight into it.', x: 0, z: 0, r: NEXT / 2 },
  { name: 'Baker Lake', what: 'A dam, a long lake, campgrounds and fishing.', x: 6400, z: -19500, r: 9000, up: true },
  { name: 'Rockport and Marblemount', what: 'Small mountain towns, big timber and the river.', x: 17600, z: 3600, r: 8500 },
  { name: 'The Dams and Ross Lake', what: 'Power stations, tunnels and high mountains. A good place to get power back.', x: 47500, z: -24500, r: 12000 },
  { name: 'Darrington', what: 'A logging town deep in the mountains.', x: 11300, z: 31500, r: 7000 },
  { name: 'Sedro-Woolley', what: 'A bigger town: more to find, and more of the dead.', x: -36100, z: 4500, r: 7000 },
  { name: 'Anacortes and the Islands', what: 'A harbor, ferries and boats.', x: -66000, z: 1500, r: 14000 },
];
