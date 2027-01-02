/**
 * What stands in the bed of the El Cajon, with nothing about how it looks: crates of what you grew, cases of beer, bags, bedrolls, and whole animals from the hunt.
 * Deer and boar have a spot of their own along one side, and nothing else goes there: they lie on top of each other, up to four. Everything else goes along the other side, two boxes high.
 * What you see in the bed is what is there. Things go across whole or not at all: nothing is lost or doubled on the way.
 */
import type { Deed } from '../player/deeds';
import { carve } from '../animals/cutting';
import { KINDS, NATURE, type Kind } from '../animals/kinds';
import { ITEMS, Pack, item, most, pounds, told, type ItemId, type Stack } from '../loot/loot';
import { stayWorn, wornOnes } from '../loot/wear';
import { BED, boxAhead } from './car';

/** An animal somebody shot, whole. */
export type Game = { kind: Kind; size: number; buck: boolean };
export type Box = 'crate' | 'case' | 'bag';
export type Load = { box: Box; stacks: Stack[] } | { game: Game } | { roll: true };
/** Something in the bed, and the number of its place. */
export type Stowed = Load & { at: number };
/** The pile of deer, from the floor up. The side for everything else: 6 to 8 on the floor from the cab back, 9 to 11 on top of those. Places 1 to 5 are from older saves, when boxes could stand all over the bed. */
export const PILE = [0, 12, 13, 14], SIDE = [6, 7, 8, 9, 10, 11], CELLS = 15;
const COLS = 3, ROWS = 3, ON_TOP = 3, OLD = 6;
/** Where the places are (m): how far apart across and along, and the first row. */
export const SPOTS = { across: 0.365, along: 0.6, first: -1.02 };
/** A crate holds this many of what you grew, a case this many cans, and a bag this many different things. */
export const CRATE = 24, CANS = 24, BAG = 6;
/** Too heavy to carry whole. */
export const heavy = (k: Kind) => k === 'bear';

/** The most the truck carries (lb), what an animal weighs before you cut it up, and what an empty box does. Four deer and a bit under 300 lb of other things. */
export const LIMIT = 800;
const WHOLE: Record<Kind, number> = { deer: 130, boar: 180, rabbit: 4, bear: 500 }, EMPTY: Record<Box, number> = { crate: 8, case: 1, bag: 3 };
export const weighs = (l: Load): number => ('game' in l ? WHOLE[l.game.kind] * l.game.size : 'roll' in l ? pounds([{ id: 'bedroll', n: 1 }]) : EMPTY[l.box] + pounds(l.stacks));
export const loadOf = (all: Load[]) => all.reduce((t, l) => t + weighs(l), 0);
/** "120 of 350 lb". */
export const loadText = (all: Load[]) => `${Math.round(loadOf(all))} of ${LIMIT} lb`;
export const TOO_MUCH = 'That is more than the truck can carry';

/** What each thing goes in. A bedroll goes as it is. */
export const boxFor = (id: ItemId): Box | null => (id === 'bedroll' ? null : item(id).kind === 'crop' ? 'crate' : id === 'beer' || id === 'soda' || id === 'energyDrink' ? 'case' : 'bag');
/** What goes on the pile: a deer or a boar, whole. */
export const big = (w: Load): boolean => 'game' in w && w.game.kind !== 'rabbit';
const at_ = (all: readonly Stowed[], at: number) => all.find((s) => s.at === at) ?? null;
/** Something from an older save still stands where the deer go. */
const crowded = (all: readonly Stowed[]) => all.some((s) => s.at < OLD && !big(s));
/** Whether it can go there now. On top there has to be a box to stand on. */
export function fits(all: readonly Stowed[], what: Load, at: number): boolean {
  if (at_(all, at)) return false;
  if (big(what)) return !crowded(all) && at === PILE.find((p) => !at_(all, p));
  const under = at_(all, at - ON_TOP);
  return SIDE.includes(at) && (at < SIDE[ON_TOP] || (under !== null && 'box' in under));
}
/** Where it would go: at the place you point at if it fits there, on top of what stands there, or else the first place it fits. -1 if there is no room. */
export const spotFor = (all: readonly Stowed[], what: Load, near = 0): number => (big(what) ? PILE : [near, near + ON_TOP, ...SIDE]).find((at) => fits(all, what, at)) ?? -1;
export function stow(all: Stowed[], what: Load, near = 0): boolean {
  const at = spotFor(all, what, near);
  if (at < 0) return false;
  all.push({ ...what, at }); return true;
}
/** Takes it out of the bed. What stood on top of it comes down. */
export function unstow(all: Stowed[], s: Stowed): void {
  all.splice(all.indexOf(s), 1);
  const above = s.at >= OLD && s.at < SIDE[ON_TOP] ? at_(all, s.at + ON_TOP) : null; if (above) above.at = s.at;
}
/** How many deer and boar lie there. */
export const piled = (all: readonly Stowed[]) => all.filter(big).length;
/** What you are looking at in one place. Anywhere on the pile it is the one on top. */
export function inCell(all: readonly Stowed[], cell: number): Stowed | null {
  const it = at_(all, cell); if (cell >= OLD && !PILE.includes(cell)) return it;
  return [...PILE].reverse().map((p) => at_(all, p)).find((s) => s !== null && big(s)) ?? it;
}
/** Why it does not go in, or null if it does. */
export function noRoom(all: readonly Stowed[], what: Load): string | null {
  if (spotFor(all, what) < 0) return !big(what) ? 'There is no room on that side of the bed' : crowded(all) ? 'Something stands where the deer go. Take it out first' : 'Four is all the pile holds';
  return loadOf([...all]) + weighs(what) > LIMIT ? TOO_MUCH : null;
}

/** Puts in a box what fits. How many did not. */
export function fill(b: { box: Box; stacks: Stack[] }, { id, n }: Stack): number {
  if (boxFor(id) !== b.box) return n;
  if (b.box === 'bag') {
    for (const s of b.stacks) if (s.id === id) { const k = Math.min(n, most(id) - s.n); s.n += k; n -= k; }
    while (n > 0 && b.stacks.length < BAG) { const k = Math.min(n, most(id)); b.stacks.push({ id, n: k }); n -= k; }
    return n;
  }
  const k = Math.min(n, (b.box === 'crate' ? CRATE : CANS) - b.stacks.reduce((t, s) => t + s.n, 0)), same = b.stacks.find((s) => s.id === id);
  if (k > 0) { if (same) same.n += k; else b.stacks.push({ id, n: k }); }
  return n - Math.max(0, k);
}

/** One thing you could do at the place you are looking at. */
export type Choice = { say: string; act(): string; /** Done at the press, with no looking about first. */ now?: boolean; /** What the hand does, if the words do not say it. */ how?: Deed; /** It takes this long (s), if not as long as the hand does. */ long?: number };
const BOXES: Record<Box, string> = { crate: 'crate', case: 'case', bag: 'bag' }, out = (p: Pack, id: ItemId, n: number) => { for (let i = 0; i < n; i++) p.take(id); };
/** Everything you could do at one place in the bed, in the order it is offered. `carry`: what is over your shoulder. `lift`: puts one there. `spare`: gets what does not fit in the pack when you cut one up. */
export function choices(all: Stowed[], cell: number, pack: Pack, carry: Game | null, blade: boolean, lift: (g: Game | null) => void, spare: (s: Stack[]) => void = () => undefined): Choice[] {
  const here = inCell(all, cell);
  if (carry) return noRoom(all, { game: carry }) ? [] : [{ say: `lay the ${NATURE[carry.kind].name} ${big({ game: carry }) && piled(all) ? 'on the pile' : 'in the bed'}`, act: () => { if (stow(all, { game: carry }, cell)) lift(null); return ''; } }];
  const ids = [...new Set(pack.stacks.map((s) => s.id))].filter((id) => item(id).kind !== 'part'), grown = ids.filter((id) => boxFor(id) === 'crate');
  /** From the pack into this box, or into a new one here. */
  const put = (what: ItemId[], name: string, box: Box): Choice => ({ say: `put ${name} in ${mine(box) ? 'the' : 'a'} ${BOXES[box]}`, act: () => {
    const same = mine(box), into = same ?? { box, stacks: [] as Stack[] }; let went = 0, left = LIMIT - loadOf(all) - (same ? 0 : EMPTY[box]), heavy_ = false;
    for (const id of what) { const n = pack.count(id), may = Math.min(n, Math.max(0, Math.floor(left / pounds([{ id, n: 1 }]) + 1e-6))), was = wornOnes(pack, id), k = may - fill(into, { id, n: may }); stayWorn(into.stacks, id, was, k); heavy_ ||= may < n; left -= pounds([{ id, n: k }]); out(pack, id, k); went += k; }
    if (!went) return heavy_ ? TOO_MUCH : `The ${BOXES[box]} is full`;
    if (!same) stow(all, into, cell);
    return `In the bed: ${what.length > 1 ? 'your farm goods' : told({ id: what[0], n: went })}`;
  } });
  /** The box you look at, if this goes in it and there is room left in it. Else it goes in a new one, on top of that or next to it. */
  const mine = (box: Box) => (here && 'box' in here && here.box === box && (spotFor(all, { box, stacks: [] }, cell) < 0 || (box === 'bag' ? here.stacks.length < BAG || here.stacks.some((s) => pack.count(s.id) && s.n < most(s.id)) : here.stacks.reduce((n, s) => n + s.n, 0) < (box === 'crate' ? CRATE : CANS))) ? here : null);
  const open = (box: Box) => mine(box) !== null || spotFor(all, { box, stacks: [] }, cell) >= 0;
  const puts = (): Choice[] => [
    ...(grown.length && open('crate') ? [put(grown, grown.length > 1 ? 'your farm goods' : ITEMS[grown[0]].name.toLowerCase(), 'crate')] : []),
    ...ids.flatMap((id) => { const box = boxFor(id); return box === 'crate' || !open(box ?? 'bag') ? [] : box ? [put([id], ITEMS[id].name.toLowerCase(), box)] : [{ say: 'put the bedroll in the bed', act: () => { if (loadOf(all) + weighs({ roll: true }) > LIMIT) return TOO_MUCH; if (stow(all, { roll: true }, cell)) pack.take(id); return 'In the bed: Bedroll'; } }]; }),
  ];
  if (!here) return puts();
  const drop = () => unstow(all, here), no = 'Your pack is full';
  if ('roll' in here) return [{ say: 'take the bedroll', act: () => { if (pack.add({ id: 'bedroll', n: 1 })) return no; drop(); return 'Took: Bedroll'; } }];
  if ('game' in here) {
    const { game } = here, { name } = NATURE[game.kind];
    return [...(blade ? [{ say: `butcher the ${name}`, act: () => { const got = butcher(game, pack, spare); drop(); return got; } }] : []), { say: `lift the ${name} out`, act: () => { drop(); lift(game); return ''; } }];
  }
  return [...here.stacks.map((s): Choice => ({ say: `take ${told(s).toLowerCase()} from the ${BOXES[here.box]}`, act: () => {
    const got = s.n - pack.add({ id: s.id, n: s.n, kept: s.kept });
    if (!got) return no;
    s.n -= got; if (!s.n) here.stacks.splice(here.stacks.indexOf(s), 1); if (!here.stacks.length) drop();
    return `Took: ${told({ id: s.id, n: got })}`;
  } })), ...puts()];
}
/** Cuts one up. What you got. `spare`: gets what does not fit in your pack. */
export function butcher(g: Game, pack: Pack, spare: (s: Stack[]) => void): string {
  let rest = 0; const got = carve(g.kind, pack, (s) => { rest = s.length; spare(s); }, g.buck); return `You got: ${got.map(told).join(', ')}. ${rest ? 'What did not fit lies beside it' : 'Cook the meat, or dry it on a rack'}`;
}

/** How tall each thing is, for what stands on top of it, and how high each of the four on the pile lies: two on the floor, one behind the other, and two on those (m). */
const TALL: Record<Box, number> = { crate: 0.285, case: 0.14, bag: 0.24 }, HIGH = [0, 0.09, 0.37, 0.46];
export const tallOf = (l: Load): number => ('box' in l ? TALL[l.box] : 0.2);
/** How high over the floor of the bed it lies (m). */
export function heightOf(all: readonly Stowed[], at: number): number {
  if (at >= PILE[1]) return HIGH[PILE.indexOf(at)];
  const under = at >= SIDE[ON_TOP] ? at_(all, at - ON_TOP) : null; return under && 'box' in under ? TALL[under.box] : 0;
}
/** The place in the bed you are looking at, in the car's own metres: 0 is anywhere on the spot for the deer, or on one of them. What stands there is taller than an empty place. `lying`: the deer themselves, as round things. */
export function cellAt(eye: { x: number; y: number; z: number }, ahead: { x: number; y: number; z: number }, reach: number, all: readonly Stowed[], lying: readonly (readonly [number, number, number, number])[] = []): { cell: number; far: number } | null {
  let best: { cell: number; far: number } | null = null;
  const look = (cell: number, x0: number, x1: number, low: number, high: number, z0: number, z1: number) => { const far = boxAhead(eye, ahead, reach, { x: x0, y: BED.floor + low, z: z0 }, { x: x1, y: BED.floor + high, z: z1 }); if (far !== null && (!best || far < best.far)) best = { cell, far }; };
  const deer = placeOf(0), long = (ROWS * SPOTS.along) / 2, old = crowded(all), n = piled(all);
  for (const [x, y, z, r] of lying) { const t = (x - eye.x) * ahead.x + (y - eye.y) * ahead.y + (z - eye.z) * ahead.z, off = (x - eye.x) ** 2 + (y - eye.y) ** 2 + (z - eye.z) ** 2 - t * t, far = t - Math.sqrt(Math.max(0, r * r - off)); if (t > 0 && off < r * r && far < reach && (!best || far < (best as { far: number }).far)) best = { cell: 0, far }; }
  if (!old) look(0, deer.x - SPOTS.across - 0.12, deer.x + SPOTS.across, -0.1, n && !lying.length ? 0.4 + HIGH[n - 1] : 0.02, deer.z - long, deer.z + long);
  for (const cell of [...(old ? [0, 1, 2, 3, 4, 5] : []), ...SIDE]) {
    const up = cell >= SIDE[ON_TOP], here = at_(all, cell); if (up && !here) continue; // you look at a box, and what you put there goes on top of it
    const { x, z } = old && cell < OLD ? oldPlace(cell) : placeOf(cell), wide = SPOTS.across / 2, foot = heightOf(all, cell);
    look(cell, x - wide, x + wide + (cell >= OLD ? 0.12 : 0), up ? foot : -0.1, foot + (here ? ('box' in here ? TALL[here.box] + (here.box === 'crate' ? 0.05 : 0) : 0.2) : 0.02), z - SPOTS.along / 2, z + SPOTS.along / 2);
  }
  return best;
}
const oldPlace = (cell: number) => ({ x: (Math.floor(cell / ROWS) - (COLS - 1) / 2) * SPOTS.across, z: SPOTS.first - (cell % ROWS) * SPOTS.along });
/** The middle of a place, in the car's own metres. The deer lie along the driver's side, as wide as two boxes. */
export const placeOf = (at: number) => (PILE.includes(at) ? { x: -SPOTS.across / 2, z: SPOTS.first - SPOTS.along } : at < OLD ? oldPlace(at) : { x: SPOTS.across, z: SPOTS.first - ((at - OLD) % ROWS) * SPOTS.along });

const num = (v: unknown, or: number, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
export function gameOf(v: unknown): Game | null { const g = (v ?? {}) as Partial<Game>, kind = KINDS.find((k) => k === g.kind); return kind && !heavy(kind) ? { kind, size: num(g.size, 1, 0.5, 1.5), buck: g.buck === true } : null; }
/** From a save, its stacks checked already: whatever makes sense goes back where it was, or to the first free place. Boxes from an older save that stood all over the bed move to their side, and what does not fit there stays where it was. */
export function restow(saved: unknown, stacksOf: (v: unknown) => Stack[]): Stowed[] {
  const all: Stowed[] = [], found: { what: Load; at: number; i: number }[] = [], turn = new Map<Stowed, number>(), keep = (i: number) => turn.set(all[all.length - 1], i);
  (Array.isArray(saved) ? saved.slice(0, CELLS) : []).forEach((s, i) => {
    const game = gameOf(s?.game), box = (['crate', 'case', 'bag'] as const).find((b) => b === s?.box);
    let what: Load | null = game ? { game } : s?.roll === true ? { roll: true } : null;
    if (!what && box) { const b = { box, stacks: [] as Stack[] }; for (const k of stacksOf(s.stacks)) fill(b, k); if (b.stacks.length) what = b; }
    if (what) found.push({ what, at: num(s.at, 0, 0, CELLS - 1), i });
  });
  const old = found.filter((f) => !big(f.what) && !SIDE.includes(f.at));
  for (const f of found.filter((f) => !old.includes(f)).sort((a, b) => a.at - b.at)) if (stow(all, f.what, f.at)) keep(f.i);
  for (const f of old) { if (stow(all, f.what, f.at)) keep(f.i); else if (!piled(all)) { const at = [f.at, 1, 2, 3, 4, 5, 0].find((k) => k < OLD && !at_(all, k)); if (at !== undefined) { all.push({ ...f.what, at }); keep(f.i); } } }
  return all.sort((a, b) => turn.get(a)! - turn.get(b)!);
}
/** What was in it when you found it. */
/** What each of the parked ones has in it when a new game starts, in the order of `PARKED`. */
export const firstLoads = (): Stowed[][] => [firstLoad(), [{ box: 'case', stacks: [{ id: 'soda', n: 6 }], at: 6 }], [{ box: 'crate', stacks: [{ id: 'corn', n: 8 }], at: 6 }, { box: 'crate', stacks: [{ id: 'onion', n: 5 }], at: 7 }]];
export const firstLoad = (): Stowed[] => [{ box: 'case', stacks: [{ id: 'beer', n: 9 }], at: 6 }, { box: 'crate', stacks: [{ id: 'potato', n: 6 }], at: 7 }, { box: 'bag', stacks: [{ id: 'bandage', n: 1 }, { id: 'beans', n: 2 }], at: 8 }];
