/** What the HUD shows, worked out from what is really so. Pure rules, no page. */
import { MELEE_IDS, isGun, type GunId, type HeldId, type MeleeId } from '../gun/rules';
import { sleepy } from '../life/needs';
import { waits } from '../life/twobeds';
import { STRIPS } from '../life/wound';
import { ITEMS, eaten, item, type ItemId, type Pack } from '../loot/loot';

/** Which way you face, in degrees: 0 north, 90 east. North is -z, and a yaw of 0 looks at it. */
export const bearing = (yaw: number) => { const d = ((-yaw * 180) / Math.PI) % 360; return d < 0 ? d + 360 : d + 0; };
/** How many degrees the compass shows from end to end, and how many its strip holds: a turn, and half of what shows past each end. */
export const SHOWN = 180, STRIP = 360 + SHOWN;
const NAMES = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
/** Every mark on the strip, by degrees from north. */
export const MARKS = Array.from({ length: STRIP / 15 + 1 }, (_, i) => { const at = i * 15 - SHOWN / 2, d = (at + 360) % 360; return { at, name: d % 45 === 0 ? NAMES[d / 45] : '' }; });
/** How far along the strip this bearing is, 0 to 1. */
export const along = (deg: number) => (deg + SHOWN / 2) / STRIP;

/** "DAY 04". */
export const dayText = (day: number) => `Day ${String(day).padStart(2, '0')}`;

/** What the eat and drink key would use now, or if you need nothing, what it has. */
export const snack = (pack: Pack, at: { food: number; water: number }): ItemId | null => pack.useful({ ...at, health: 100 }) ?? pack.stacks.find((s) => eaten(s.id))?.id ?? null;
/** What the medicine key would use now. `wound`: it is a bad one, and with no medicine cloth has to do. */
export const dose = (pack: Pack, health: number, wound = false): ItemId | null => pack.remedy(Math.max(1, 100 - health)) ?? (wound && pack.count('cloth') >= STRIPS ? 'cloth' : null);

export type Slot = { what: HeldId | ItemId | null; name: string; /** How many, where it matters. */ n: number | null; on: boolean };
/** What you call a gun: in its place on screen, on the Weapons tab and in the list of keys. */
export const GUN_NAMES: Record<GunId, string> = { pistol: 'Pistol', shotgun: 'Sawed-off', pump: 'Pump shotgun', rifle: 'Hunting rifle' };
/** The five places at the bottom: pistol, long gun (the one its key brings up), blade, something to eat or drink, something for a wound. */
export function hotbar(pack: Pack, s: { held: HeldId; /** Which of your long guns, or null while you have none. */ shotgun?: GunId | null; /** Which of your blades. */ blade?: MeleeId | null; food: number; water: number; health: number; /** A bad one (`life/wound.ts`). */ wound?: boolean; using: ItemId | null }): Slot[] {
  const blades = MELEE_IDS.filter((id) => pack.count(id) > 0), blade = isGun(s.held) ? s.blade ?? blades[0] ?? null : s.held;
  const carried = (id: ItemId | null, on: boolean): Slot => ({ what: id, name: id ? ITEMS[id].name : '', n: id ? pack.count(id) : null, on });
  const busy = s.using, food = busy && eaten(busy) ? busy : snack(pack, s), medic = busy && !eaten(busy) ? busy : dose(pack, s.health, s.wound);
  return [
    ...(['pistol', s.shotgun === undefined ? 'shotgun' : s.shotgun] as const).map((id): Slot => ({ what: id, name: id ? GUN_NAMES[id] : '', n: null, on: !busy && id !== null && s.held === id })),
    { what: blade, name: blade ? ITEMS[blade].name : '', n: null, on: !busy && blade !== null && s.held === blade },
    carried(food, busy !== null && food === busy), carried(medic, busy !== null && medic === busy),
  ];
}

export type Task = { title: string; more: string };
const DRY_TAP = { title: 'Find water', more: 'A tap with a bottle, or the river if you boil it' }, UNBOILED = { title: 'Make water safe', more: 'Boil your river water at a fire' };
/** The one thing you most need to do, or null when nothing presses. `key`: what a key is called now. */
export function task(pack: Pack, s: { health: number; /** A bad one, that stays until it is seen to. */ wound?: boolean; food: number; water: number; hour: number; loaded: number; /** There is a bedroll of yours laid out. */ camp: boolean; /** Shutting up a house: is there a hammer, enough boards and nails for a start, and how many boards are up? `eve`: a big night is this near (nights). */ /** Where your bag lies, if you dropped one. */ bag?: string | null; /** The nearest house of yours: how far and which way, or '' when you are in it. Null with none yet. */ house?: string | null; fort?: { up: number; eve: number; /** They are at the walls now. */ on?: boolean }; /** Bad water made you sick. */ sick?: boolean; /** The other player lies in a bed already: who. */ waits?: string; /** The next thing to do, once nothing presses. */ goal?: Task | null }, key: { eat: string; medicine: string; make: string }): Task | null {
  const has = (what: 'feeds' | 'wets') => pack.stacks.some((k) => item(k.id)[what]);
  const wetless = pack.count('river') ? UNBOILED : DRY_TAP;
  if (s.health < 40 || s.wound) return pack.remedy(1) ? { title: 'Treat your wounds', more: `Press ${key.medicine} to use medicine` } : dose(pack, s.health, s.wound) ? { title: 'Treat your wounds', more: `Press ${key.medicine} to tie cloth round it` } : { title: 'Find medicine', more: s.wound ? `The clinic and bathrooms, or ${STRIPS} cloth from the dead` : 'Check the clinic and bathrooms' };
  if (s.sick && pack.count('pills')) return { title: 'You are sick', more: `Press ${key.medicine} to take painkillers` };
  if (s.water < 30 && s.water <= s.food) return has('wets') ? { title: 'Drink something', more: `Press ${key.eat} to drink` } : wetless;
  if (s.food < 30) return has('feeds') ? { title: 'Eat something', more: `Press ${key.eat} to eat` } : { title: 'Find food', more: 'Kitchens, gardens, berries, fish, or hunt' };
  if (s.water < 30) return has('wets') ? { title: 'Drink something', more: `Press ${key.eat} to drink` } : wetless;
  if (s.bag) return { title: 'Get your bag back', more: s.bag };
  const { fort } = s;
  if (fort?.on) return { title: 'The horde is here', more: 'Put them all down, or hold out until dawn' };
  if (fort?.eve === 0 && s.hour >= 12) return { title: 'The horde comes tonight', more: fort.up < 4 ? 'Board up a house, or keep moving' : 'Get inside and shut the doors' };
  if (sleepy(s.hour) && s.waits) return waits(s.waits);
  if (sleepy(s.hour) && s.house !== undefined && s.house !== null) return s.house ? { title: 'Get home', more: s.house } : { title: 'Get some sleep', more: 'Shut the doors, then find your bed' };
  if (sleepy(s.hour)) return pack.count('sleepbag') || pack.count('bedroll') ? { title: 'Find shelter', more: `Press ${key.make} to lay out your ${pack.count('sleepbag') ? 'sleeping bag' : 'bedroll'}` } : { title: 'Find shelter', more: s.camp ? 'Get back to your bedroll' : 'Find a bed to sleep in' };
  if (s.loaded + pack.count('rounds') + pack.count('shells') + pack.count('riflerounds') === 0) return { title: 'Find ammunition', more: 'Search the dead and the cars' };
  return s.goal ?? null;
}

export type Tip = { key: string; does: string; /** Picked out. */ on?: boolean; /** It is so already. */ now?: boolean };
/** The short list over your health. */
export type Tips = { title?: string; more?: string; list: Tip[] };
/** The driving controls, for the short list over your health. A control with no key is left out. */
export const driving = (k: { gas: string; brake: string; steer: string; hand: string; view: string; light: string; out: string }): Tip[] =>
  [[k.gas, 'Go'], [k.brake, 'Brake, back up'], [k.steer, 'Steer'], [k.hand, 'Hand brake'], [k.view, 'Change view'], [k.light, 'Lights'], [k.out, 'Get out']].map(([key, does]) => ({ key: key.trim(), does })).filter((t) => t.key);

/** The map is drawn from the south, looking down this steeply (radians). North to south keeps its true length, and what stands up leans north. */
export const TILT = (56 * Math.PI) / 180;
/** Where a spot is on the drawn map, in metres right and down from the middle. */
export const onMap = (x: number, y: number, z: number) => ({ u: x, v: z - y / Math.tan(TILT) });
/** How many metres the round map shows across. */
export const ACROSS = 160;
type Spot3 = { x: number; y: number; z: number };
/** Where somebody else is on it, from its middle, as shares of its width. Too far off to show, they are at its edge. */
export function marker(you: Spot3, them: Spot3): { u: number; v: number; edge: boolean } {
  const a = onMap(you.x, you.y, you.z), b = onMap(them.x, them.y, them.z), u = (b.u - a.u) / ACROSS, v = (b.v - a.v) / ACROSS, far = Math.hypot(u, v), k = far > 0.46 ? 0.46 / far : 1;
  return { u: u * k, v: v * k, edge: k < 1 };
}
