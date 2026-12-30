/** What a companion would do next if you ask them: they look at how you both are, what you carry, what you build and what is coming. Pure rules, no page. */
import { told, type Cost } from '../build/stuff';
import { item, type Stack } from '../loot/loot';
import type { Task } from './tasks';
import type { Want } from './trips';

/** Something they, or you, can do about it. `give`: hand you what you need. `heal`: you give them something for a wound. `packs`: look at both packs. */
export type Deed = { do: 'fetch'; want: Want } | { do: 'task'; task: Task } | { do: 'give'; what: Helps } | { do: 'heal' } | { do: 'packs' };
export type Helps = 'medic' | 'drinks' | 'meals' | 'ammo';
export type Tip = { id: string; say: string; /** On its button. */ label?: string; deed?: Deed; /** The more, the more pressing. */ weight: number };
type Has = Record<Helps, number>;
export type Look = {
  you: Has & { health: number; food: number; water: number; /** Rounds and shells, loaded or not. */ loaded: number }; them: Has & { health: number; full: boolean };
  /** Hours until the dark of a big night, if it is the next one, or null. */ horde: number | null;
  /** Pieces marked out and not built, and what is missing for them. */ plans: number; lacks: Cost;
  /** Pieces of yours that are damaged, and whether there is something to mend them with. */ broken: number; mends: boolean;
  /** Night, or soon, and nowhere to sleep. */ homeless: boolean; /** Places near here that nobody has looked through. */ near: number;
};
/** Said out loud without being asked from here on. */
export const URGENT = 70;
/** What somebody carries that helps. */
export function tally(stacks: readonly Stack[]): Has {
  const out: Has = { medic: 0, drinks: 0, meals: 0, ammo: 0 };
  for (const { id, n } of stacks) { const { kind, feeds } = item(id); if (kind === 'medic' || kind === 'ammo') out[kind] += n; else if (kind === 'water') out.drinks += n; else if (feeds) out.meals += n; }
  return out;
}

/** At most three, the most pressing first. There is always one. */
export function advise(s: Look): Tip[] {
  const out: Tip[] = [], { you, them } = s, tip = (weight: number, id: string, say: string, label?: string, deed?: Deed) => { out.push({ id, say, weight, ...(label ? { label, deed } : {}) }); };
  const fetch = (want: Want): Deed => ({ do: 'fetch', want }), give = (what: Helps): Deed => ({ do: 'give', what }), task = (t: Task): Deed => ({ do: 'task', task: t });
  if (you.health < 65) { if (you.medic) tip(90, 'hurt', 'You are hurt. Use what you have for it.'); else if (them.medic) tip(98, 'hurt', 'You are hurt, and I have something for that.', 'Give it to me', give('medic')); else tip(88, 'hurt', 'You are hurt, and neither of us has a bandage.', 'Find medicine', fetch('medicine')); }
  if (you.water < 40) { const w = you.water < 20 ? 94 : 62; if (you.drinks) tip(w, 'thirsty', 'You should drink something.'); else if (them.drinks) tip(w, 'thirsty', 'You need to drink. Have one of mine.', 'Give it to me', give('drinks')); else tip(w, 'thirsty', 'You need water, and we have none.', 'Find food and water', fetch('meals')); }
  if (you.food < 35) { const w = you.food < 18 ? 92 : 60; if (you.meals) tip(w, 'hungry', 'You should eat something.'); else if (them.meals) tip(w, 'hungry', 'You need to eat. Have some of mine.', 'Give it to me', give('meals')); else tip(w, 'hungry', 'We need something to eat.', 'Find food and water', fetch('meals')); }
  if (them.health < 60) { if (you.medic) tip(74, 'mate', 'I am hurt. Can you spare something for it?', 'Patch them up', { do: 'heal' }); else tip(40, 'mate', 'I am hurt. Give me a while before I go anywhere alone.'); }
  if (s.broken) { const w = s.horde !== null && s.horde < 12 ? 86 : 46; if (s.mends) tip(w, 'broken', `${s.broken > 1 ? `${s.broken} pieces` : 'A piece'} of what we built ${s.broken > 1 ? 'are' : 'is'} damaged. I can mend that.`, 'Mend it', task('mend')); else tip(w, 'broken', 'What we built is damaged, and we have nothing to mend it with.', 'Find building materials', fetch('build')); }
  if (s.horde !== null && s.horde < 12) tip(s.horde < 4 ? 84 : 58, 'horde', s.horde < 1 ? 'They are coming. Stay behind walls.' : `The horde is about ${Math.round(s.horde)} hour${Math.round(s.horde) === 1 ? '' : 's'} away. We should be behind walls by then.`);
  if (you.loaded < 14) { const w = you.loaded < 6 ? 76 : 44; if (them.ammo) tip(w, 'ammo', 'You are low on ammo. Take mine.', 'Give it to me', give('ammo')); else tip(w, 'ammo', 'You are low on ammo.', 'Find ammo', fetch('ammo')); }
  if (s.homeless) tip(52, 'night', 'It gets dark. We need a bed and a door that shuts.');
  const short = Object.keys(s.lacks) as (keyof Cost)[];
  if (s.plans && short.length) { const rocks = short.every((k) => k === 'stones'); tip(48, 'plans', `For what you marked out we need ${told(s.lacks)}.`, rocks ? 'Gather stones' : 'Find building materials', rocks ? task('stones') : fetch('build')); }
  if (them.full) tip(42, 'full', 'My pack is full. Take what you want out of it.', 'Look at our packs', { do: 'packs' });
  if (you.meals + them.meals < 2 && you.food >= 35) tip(34, 'larder', 'We have hardly anything left to eat.', 'Find food and water', fetch('meals'));
  if (!you.medic && !them.medic && you.health >= 65) tip(30, 'medicine', 'We have nothing for a wound.', 'Find medicine', fetch('medicine'));
  if (s.near) tip(16, 'near', s.near > 1 ? `Nobody has looked through ${s.near > 30 ? 'most' : `${s.near}`} of the places near here.` : 'There is one place near here nobody has looked through.', 'Search near here', task('search'));
  tip(5, 'quiet', 'All quiet. I could gather some wood.', 'Gather wood', task('wood'));
  return out.sort((a, b) => b.weight - a.weight).slice(0, 3);
}

/** What they bring you without being asked: you need it badly, you have none, and they do. */
export function lends(you: Look['you'], them: Has): Helps | null {
  if (you.health < 45 && !you.medic && them.medic) return 'medic';
  if (you.water < 22 && !you.drinks && them.drinks) return 'drinks';
  if (you.food < 18 && !you.meals && them.meals) return 'meals';
  return you.loaded < 5 && them.ammo ? 'ammo' : null;
}

/** Says the most pressing thing out loud now and then: each at most once in a while, never two in a row. */
export class Nudge {
  private said = new Map<string, number>(); private t = 45;
  constructor(private readonly gap = 90, private readonly again = 420) {}
  update(dt: number, tips: readonly Tip[]): string | null {
    this.t += dt; for (const [k, v] of this.said) this.said.set(k, v + dt); if (this.t < this.gap) return null;
    const tip = tips.find((t) => t.weight >= URGENT && (this.said.get(t.id) ?? Infinity) > this.again); if (!tip) return null;
    this.t = 0; this.said.set(tip.id, 0); return tip.say;
  }
}
