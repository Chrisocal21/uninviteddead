/**
 * What stands in the bed of the El Cajon, with nothing about how it looks: crates of what you grew, cases of beer, bags, bedrolls, and whole animals from the hunt. Every one has
 * places of its own, so what you see in the bed is what is there. Things go across whole or not at all: nothing is lost or doubled on the way. The places are from Open Most Days (`cargo.ts`).
 */
import type { Deed } from '../player/deeds';
import { KINDS, NATURE, type Kind } from '../animals/kinds';
import { ITEMS, Pack, item, most, pounds, told, type ItemId, type Stack } from '../loot/loot';
import { BED, boxAhead } from './car';

/** An animal somebody shot, whole. */
export type Game = { kind: Kind; size: number; buck: boolean };
export type Box = 'crate' | 'case' | 'bag';
export type Load = { box: Box; stacks: Stack[] } | { game: Game } | { roll: true };
/** Something in the bed, and the first place it takes up: counted from the cab back, and then on across. */
export type Stowed = Load & { at: number };
export const COLS = 3, ROWS = 3, CELLS = COLS * ROWS;
/** Where the places are (m): how far apart across and along, and the first row. */
export const SPOTS = { across: 0.365, along: 0.6, first: -1.02 };
/** A crate holds this many of what you grew, a case this many cans, and a bag this many different things. */
export const CRATE = 24, CANS = 24, BAG = 6;
/** Too heavy to carry whole. */
export const heavy = (k: Kind) => k === 'bear';

/** The most the truck carries (lb), what an animal weighs before you cut it up, and what an empty box does. */
export const LIMIT = 350;
const WHOLE: Record<Kind, number> = { deer: 130, boar: 180, rabbit: 4, bear: 500 }, EMPTY: Record<Box, number> = { crate: 8, case: 1, bag: 3 };
export const weighs = (l: Load): number => ('game' in l ? WHOLE[l.game.kind] * l.game.size : 'roll' in l ? pounds([{ id: 'bedroll', n: 1 }]) : EMPTY[l.box] + pounds(l.stacks));
export const loadOf = (all: Load[]) => all.reduce((t, l) => t + weighs(l), 0);
/** "120 of 350 lb". */
export const loadText = (all: Load[]) => `${Math.round(loadOf(all))} of ${LIMIT} lb`;
export const TOO_MUCH = 'That is more than the truck can carry';

/** What each thing goes in. A bedroll goes as it is. */
export const boxFor = (id: ItemId): Box | null => (id === 'bedroll' ? null : item(id).kind === 'crop' ? 'crate' : id === 'beer' || id === 'soda' ? 'case' : 'bag');
/** The places something takes up if it starts at `at`, or null if it cannot go there. A deer or a boar lies all the way along, two places wide. */
export function takes(what: Load, at: number): number[] | null {
  if (!Number.isInteger(at) || at < 0 || at >= CELLS) return null;
  if (!('game' in what) || what.game.kind === 'rabbit') return [at];
  return at % ROWS || at + ROWS >= CELLS ? null : Array.from({ length: ROWS * 2 }, (_, i) => at + i);
}
const used = (all: Stowed[]) => new Set(all.flatMap((s) => takes(s, s.at) ?? []));
/** Where it would go: over the place you point at if it fits there, or else the first place it fits. -1 if there is no room. */
export function spotFor(all: Stowed[], what: Load, near = 0): number {
  const full = used(all), fits = Array.from({ length: CELLS }, (_, i) => i).filter((at) => takes(what, at)?.every((c) => !full.has(c)));
  return fits.find((at) => takes(what, at)!.includes(near)) ?? fits[0] ?? -1;
}
export function stow(all: Stowed[], what: Load, near = 0): boolean {
  const at = spotFor(all, what, near);
  if (at < 0) return false;
  all.push({ ...what, at }); return true;
}
export const inCell = (all: Stowed[], cell: number): Stowed | null => all.find((s) => takes(s, s.at)!.includes(cell)) ?? null;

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
/** Everything you could do at one place in the bed, in the order it is offered. `carry`: what is over your shoulder. `lift`: puts one there. */
export function choices(all: Stowed[], cell: number, pack: Pack, carry: Game | null, blade: boolean, lift: (g: Game | null) => void): Choice[] {
  const here = inCell(all, cell);
  if (carry) return spotFor(all, { game: carry }, cell) < 0 || loadOf(all) + weighs({ game: carry }) > LIMIT ? [] : [{ say: `lay the ${NATURE[carry.kind].name} in the bed`, act: () => { if (stow(all, { game: carry }, cell)) lift(null); return ''; } }];
  const ids = [...new Set(pack.stacks.map((s) => s.id))].filter((id) => item(id).kind !== 'part'), grown = ids.filter((id) => boxFor(id) === 'crate');
  /** From the pack into this box, or into a new one here. */
  const put = (what: ItemId[], name: string, box: Box): Choice => ({ say: `put ${name} in ${here ? 'the' : 'a'} ${BOXES[box]}`, act: () => {
    const into = here && 'box' in here ? here : { box, stacks: [] as Stack[] }; let went = 0, left = LIMIT - loadOf(all) - (here ? 0 : EMPTY[box]), heavy_ = false;
    for (const id of what) { const n = pack.count(id), may = Math.min(n, Math.max(0, Math.floor(left / pounds([{ id, n: 1 }]) + 1e-6))), k = may - fill(into, { id, n: may }); heavy_ ||= may < n; left -= pounds([{ id, n: k }]); out(pack, id, k); went += k; }
    if (!went) return heavy_ ? TOO_MUCH : `The ${BOXES[box]} is full`;
    if (!here) stow(all, into, cell);
    return `In the bed: ${what.length > 1 ? 'your farm goods' : told({ id: what[0], n: went })}`;
  } });
  const puts = (only?: Box): Choice[] => [
    ...(grown.length && (!only || only === 'crate') ? [put(grown, grown.length > 1 ? 'your farm goods' : ITEMS[grown[0]].name.toLowerCase(), 'crate')] : []),
    ...ids.flatMap((id) => { const box = boxFor(id); return box === 'crate' || (only && box !== only) ? [] : box ? [put([id], ITEMS[id].name.toLowerCase(), box)] : [{ say: 'put the bedroll in the bed', act: () => { if (loadOf(all) + weighs({ roll: true }) > LIMIT) return TOO_MUCH; if (stow(all, { roll: true }, cell)) pack.take(id); return 'In the bed: Bedroll'; } }]; }),
  ];
  if (!here) return puts();
  const drop = () => { all.splice(all.indexOf(here), 1); }, no = 'Your pack is full';
  if ('roll' in here) return [{ say: 'take the bedroll', act: () => { if (pack.add({ id: 'bedroll', n: 1 })) return no; drop(); return 'Took: Bedroll'; } }];
  if ('game' in here) {
    const { game } = here, { name } = NATURE[game.kind];
    return [...(blade ? [{ say: `butcher the ${name}`, act: () => { const got = butcher(game, pack); if (got) drop(); return got ?? no; } }] : []), { say: `lift the ${name} out`, act: () => { drop(); lift(game); return ''; } }];
  }
  return [...here.stacks.map((s): Choice => ({ say: `take ${told(s).toLowerCase()} from the ${BOXES[here.box]}`, act: () => {
    const got = s.n - pack.add({ id: s.id, n: s.n });
    if (!got) return no;
    s.n -= got; if (!s.n) here.stacks.splice(here.stacks.indexOf(s), 1); if (!here.stacks.length) drop();
    return `Took: ${told({ id: s.id, n: got })}`;
  } })), ...puts(here.box)];
}
/** Cuts one up. What you got, or null if your pack has not got room for all of it: then nothing happens. */
export function butcher(g: Game, pack: Pack): string | null {
  const n = NATURE[g.kind].meat;
  if (pack.room('raw') < n) return null;
  pack.add({ id: 'raw', n }); return `Took: ${told({ id: 'raw', n })}. Cook it at a camp`;
}

/** The place in the bed you are looking at, in the car's own metres. What stands there is taller than an empty place. */
export function cellAt(eye: { x: number; y: number; z: number }, ahead: { x: number; y: number; z: number }, reach: number, all: Stowed[]): { cell: number; far: number } | null {
  let best: { cell: number; far: number } | null = null;
  for (let cell = 0; cell < CELLS; cell++) {
    const { x, z } = placeOf(cell), wide = SPOTS.across / 2 + (Math.floor(cell / ROWS) === 1 ? 0 : 0.12), mid = x + Math.sign(x) * 0.12, far = boxAhead(eye, ahead, reach, { x: mid - wide, y: BED.floor - 0.1, z: z - SPOTS.along / 2 }, { x: mid + wide, y: BED.floor + (inCell(all, cell) ? 0.36 : 0.02), z: z + SPOTS.along / 2 });
    if (far !== null && (!best || far < best.far)) best = { cell, far };
  }
  return best;
}
export const placeOf = (cell: number) => ({ x: (Math.floor(cell / ROWS) - (COLS - 1) / 2) * SPOTS.across, z: SPOTS.first - (cell % ROWS) * SPOTS.along });

const num = (v: unknown, or: number, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
export function gameOf(v: unknown): Game | null { const g = (v ?? {}) as Partial<Game>, kind = KINDS.find((k) => k === g.kind); return kind && !heavy(kind) ? { kind, size: num(g.size, 1, 0.5, 1.5), buck: g.buck === true } : null; }
/** From a save, its stacks checked already: whatever makes sense goes back where it was, or to the first free place. */
export function restow(saved: unknown, stacksOf: (v: unknown) => Stack[]): Stowed[] {
  const all: Stowed[] = [];
  for (const s of Array.isArray(saved) ? saved.slice(0, CELLS) : []) {
    const game = gameOf(s?.game), box = (['crate', 'case', 'bag'] as const).find((b) => b === s?.box);
    let what: Load | null = game ? { game } : s?.roll === true ? { roll: true } : null;
    if (!what && box) { const b = { box, stacks: [] as Stack[] }; for (const k of stacksOf(s.stacks)) fill(b, k); if (b.stacks.length) what = b; }
    if (what) stow(all, what, num(s.at, 0, 0, CELLS - 1));
  }
  return all;
}
/** What was in it when you found it: all down one side, so there is room for a deer. */
/** What each of the parked ones has in it when a new game starts, in the order of `PARKED`. */
export const firstLoads = (): Stowed[][] => [firstLoad(), [{ box: 'case', stacks: [{ id: 'soda', n: 6 }], at: 6 }], [{ box: 'crate', stacks: [{ id: 'corn', n: 8 }], at: 6 }, { box: 'crate', stacks: [{ id: 'onion', n: 5 }], at: 7 }]];
export const firstLoad = (): Stowed[] => [{ box: 'case', stacks: [{ id: 'beer', n: 9 }], at: 6 }, { box: 'crate', stacks: [{ id: 'potato', n: 6 }], at: 7 }, { box: 'bag', stacks: [{ id: 'bandage', n: 1 }, { id: 'beans', n: 2 }], at: 8 }];
