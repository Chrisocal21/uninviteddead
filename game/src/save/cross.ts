/** Going from one place to the next: what comes along, what stays behind, and what you find when you come back. Pure rules. */
import { pass } from '../farm/garden';
import { FIRST } from '../friend/companion';
import { olderBy } from '../life/boards';
import { GATES, type Gate } from '../world/places';
import { newCars, type Left, type Save, type Spot } from './save';

/** What belongs to a place and not to you. */
export const leftOf = (s: Save, home: Spot | null): Left => ({ hours: s.hours, home, bags: s.bags, beds: s.beds, rolls: s.rolls, fires: s.fires, ...(s.dishes ? { dishes: s.dishes } : {}), ...(s.trunks ? { trunks: s.trunks } : {}), ...(s.baits ? { baits: s.baits } : {}), looked: s.looked, picked: s.picked, cars: s.cars, laid: s.laid, doors: s.doors, ways: s.ways, homes: s.homes, built: s.built, houses: s.houses, plans: s.plans, ...(s.sites ? { sites: s.sites } : {}), boxes: s.boxes, things: s.things });
/** `s`: everything as it is where you are now, with the hours the way takes already gone by. `home`: where you wake up here, if anywhere. `by`: which of the cars you are in, and whether your companion is in it with you. */
export function cross(s: Save, gate: Gate, home: Spot | null, by: { car: number; mate: boolean } | null): Save {
  const { arrive } = GATES[gate.to].find((g) => g.to === s.place)!, foot = { x: arrive.x, z: arrive.z, yaw: arrive.yaw + Math.PI }, there = s.away[gate.to], left = leftOf(s, home);
  const mine = by && s.cars[by.car]; if (mine) left.cars = s.cars.filter((c) => c !== mine);
  const cars = [...(there?.cars ?? newCars(gate.to)), ...(mine ? [{ ...mine, ...arrive }] : [])];
  const beds = (there?.beds ?? []).map((b) => { const now = { ...b, x: 0, z: 0, yaw: 0, seed: 0 }; pass(now, s.hours - there!.hours); return { wet: now.wet, crop: now.crop, grown: now.grown }; });
  const things = (there?.things ?? []).map((t) => { if (!t.soil) return t; const soil = { ...t.soil }; pass(soil, s.hours - there!.hours); return { ...t, soil }; }); // and what grows in your own boxes
  const ways = Object.fromEntries(Object.entries(there?.ways ?? {}).map(([k, w]) => [k, w.boards ? { ...w, old: olderBy(w.old ?? 0, (s.hours - there!.hours) / 24) } : w]));
  // whoever you have asked along comes too, and whoever you have not is by the road there
  const { friend } = s, far = friend.met ? -4 : 16, side = friend.met ? 2.6 : 5.5, sin = Math.sin(arrive.yaw), cos = Math.cos(arrive.yaw), beside = { x: arrive.x + sin * far - cos * side, z: arrive.z + cos * far + sin * side };
  const away = { ...s.away, [s.place]: left }; delete away[gate.to];
  return {
    ...s, unslept: undefined, bags: [], rolls: [], fires: [], dishes: [], trunks: [], baits: [], looked: {}, picked: {}, laid: [], doors: {}, homes: {}, built: [], plans: [], boxes: [], houses: {}, ...there, beds, things, ways, cars, hours: s.hours, home: there?.home ?? foot, place: gate.to, away,
    at: { ...foot, car: mine ? cars.length - 1 : null, mate: !!mine && !!by?.mate },
    friend: { ...friend, ...beside, yaw: friend.met ? foot.yaw : FIRST.yaw, order: friend.met ? 'follow' : 'wait', trip: null },
  };
}
