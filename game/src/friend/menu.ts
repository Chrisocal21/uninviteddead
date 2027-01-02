/**
 * What you can set your companion to: a few columns of switches, with a word or two on each. The small menu over the game and the page about them both show this.
 * Pure rules, no page: which columns there are, what is on, what cannot be done now, and getting about in it with keys or a controller.
 */
import { MELEE, type MeleeId } from '../gun/rules';
import type { Icon } from '../hud/icons';
import type { Deed, Helps } from './advice';
import { MANNERS, type Manner, type Order } from './companion';
import { TALK_IDS, type Talks } from './heart';
import { STANCES, type Stance } from './post';
import { GATHERS, type Task } from './tasks';
import { KINDS, type Want } from './trips';

/** What a press on one does. */
export type Does = { do: 'keep'; stance: Stance } | { do: 'wait' } | { do: 'back' } | { do: 'fight'; manner: Manner } | { do: 'near'; task: Task } | { do: 'get'; want?: Want } | { do: 'packs' } | { do: 'spare' } | { do: 'patch' } | { do: 'help'; what: Helps } | { do: 'page' } | { do: 'talk'; talks: Talks } | { do: 'blade'; blade: MeleeId };
export type Pick = { id: string; label: string; icon: Icon; does: Does; /** Is it switched on? Undefined: it is no switch, it happens once. */ on?: boolean; /** Why not now. */ no?: string; /** They would do this one next, if it were up to them. */ tip?: true };
export type Column = { id: 'stay' | 'fight' | 'near' | 'get' | 'hand' | 'talk' | 'blade'; title: string; picks: Pick[] };
export type Mate = {
  order: Order; stance: Stance; manner: Manner; task: Task | null; talks: Talks; weapon: MeleeId; blades: readonly MeleeId[];
  /** Away looking for supplies. */ out: boolean; /** Why they cannot start on anything, or nothing. */ busy: string; /** Close enough to hand things over. */ here: boolean; hatchet: boolean; full: boolean; /** Hurt, and you have something for it. */ patch: boolean; /** Something you built is damaged. */ broken: boolean; /** A drying rack stands near by. */ rack?: boolean;
  /** What they think comes next. */ next?: Deed;
};

const STAY: Record<Stance, string> = { easy: 'With me', close: 'Stay close', apart: 'Lookout', back: 'Behind me' }, FIGHT: Record<Manner, string> = { passive: 'Stay out', protective: 'Protect us', aggressive: 'Attack' };
const NEAR: Record<Task, string> = { search: 'Search', wood: 'Branches', logs: 'Logs', fiber: 'Fiber', stones: 'Stones', strip: 'Take apart', mend: 'Mend', tend: 'Drying rack' }, NEAR_ICON: Record<Task, Icon> = { search: 'search', wood: 'wood', logs: 'logs', fiber: 'fiber', stones: 'stones', strip: 'parts', mend: 'mend', tend: 'meals' };
const GET: Record<(typeof KINDS)[number], string> = { build: 'Materials', meals: 'Food, water', medicine: 'Medicine', ammo: 'Ammo' }, TALK: Record<Talks, string> = { lots: 'A lot', some: 'Sometimes', little: 'Rarely' }, HELP: Record<Helps, string> = { medic: 'Give medicine', drinks: 'Give a drink', meals: 'Give food', ammo: 'Give ammo' };

/** Is this what they had in mind? */
const same = (d: Deed | undefined, p: Does): boolean => !!d && ((d.do === 'fetch' && p.do === 'get' && p.want === d.want) || (d.do === 'task' && p.do === 'near' && p.task === d.task) || (d.do === 'give' && p.do === 'help' && p.what === d.what) || (d.do === 'heal' && p.do === 'patch') || (d.do === 'packs' && p.do === 'packs'));

/** `all`: the page, with what you seldom change as well. The small menu has a way to that page instead. */
export function columnsOf(m: Mate, all = false): Column[] {
  const pick = (id: string, label: string, icon: Icon, does: Does, on?: boolean, no?: string | false): Pick => ({ id, label, icon, does, ...(on === undefined ? {} : { on }), ...(no ? { no } : {}), ...(!no && !on && same(m.next, does) ? { tip: true as const } : {}) });
  const fight: Column = { id: 'fight', title: 'Fight', picks: MANNERS.map((s) => pick(`fight ${s}`, FIGHT[s], s, { do: 'fight', manner: s }, m.manner === s)) };
  const rare: Column[] = all ? [{ id: 'talk', title: 'Talk', picks: TALK_IDS.map((t) => pick(`talk ${t}`, TALK[t], 'talk', { do: 'talk', talks: t }, m.talks === t)) }, ...(m.blades.length > 1 ? [{ id: 'blade' as const, title: 'Weapon', picks: m.blades.map((b) => pick(`blade ${b}`, MELEE[b].name, 'aggressive', { do: 'blade', blade: b }, m.weapon === b)) }] : [])] : [];
  const page = all ? [] : [pick('page', 'More', 'more', { do: 'page' })];
  if (m.out) return [{ id: 'stay', title: 'Away', picks: [pick('back', 'Come back', 'come', { do: 'back' }), ...page] }, fight, ...rare];
  const far = !m.here && 'Get closer first', tasks: Task[] = ['search', ...GATHERS, 'strip', ...(m.broken ? ['mend' as const] : [])], laden = m.full && 'Their pack is full';
  return [
    { id: 'stay', title: 'Where', picks: [...STANCES.map((s) => pick(`stay ${s}`, STAY[s], s, { do: 'keep', stance: s }, m.order === 'follow' && m.stance === s)), pick('wait', 'Wait here', 'wait', { do: 'wait' }, m.order === 'wait', m.order !== 'wait' && m.busy), ...(m.rack ? [pick('near tend', NEAR.tend, NEAR_ICON.tend, { do: 'near', task: 'tend' }, m.task === 'tend', m.task !== 'tend' && m.busy)] : [])] },
    fight,
    { id: 'near', title: 'Near here', picks: tasks.map((t) => pick(`near ${t}`, NEAR[t], NEAR_ICON[t], { do: 'near', task: t }, m.task === t, m.task !== t && (m.busy || (t !== 'mend' && laden) || (t === 'logs' && !m.hatchet && 'They need an axe')))) },
    { id: 'get', title: 'Go and get', picks: [...KINDS.map((w) => pick(`get ${w}`, GET[w], w, { do: 'get', want: w }, undefined, m.busy || laden)), pick('get any', 'Anything', 'any', { do: 'get' }, undefined, m.busy || laden)] },
    ...rare,
    { id: 'hand', title: 'Hand over', picks: [
      ...(m.next?.do === 'give' ? [pick(`help ${m.next.what}`, HELP[m.next.what], 'give', { do: 'help', what: m.next.what })] : []), ...(m.patch ? [pick('patch', 'Patch them up', 'patch', { do: 'patch' }, undefined, far)] : []),
      ...(all ? [] : [pick('packs', 'Both packs', 'packs', { do: 'packs' }, undefined, far)]), pick('spare', 'Give me spares', 'give', { do: 'spare' }, undefined, far), ...page,
    ] },
  ];
}

/** Where you are in it: the column, and how far down. */
export type At = { col: number; row: number };
/** Still on something, after the columns changed. */
export const keep = (cols: readonly Column[], at: At): At => { const col = Math.max(0, Math.min(cols.length - 1, at.col)); return { col, row: Math.max(0, Math.min((cols[col]?.picks.length ?? 1) - 1, at.row)) }; };
export const at = (cols: readonly Column[], { col, row }: At): Pick | undefined => cols[col]?.picks[row];
/** The one that is on in a column, or the first. */
const best = (c: Column) => Math.max(0, c.picks.findIndex((p) => p.on));
/** One further that way. Up and down go round within the column, left and right go round all of them. */
export function step(cols: readonly Column[], from: At, way: 'Up' | 'Down' | 'Left' | 'Right'): At {
  if (!cols.length) return from; const { col, row } = keep(cols, from), n = cols[col].picks.length;
  if (way === 'Up' || way === 'Down') return { col, row: (row + (way === 'Up' ? -1 : 1) + n) % n };
  return keep(cols, { col: (col + (way === 'Left' ? -1 : 1) + cols.length) % cols.length, row });
}
/** A number key: to that column, on what is on in it. Again: one further down. */
export const jump = (cols: readonly Column[], from: At, n: number): At => (!cols[n - 1] ? from : from.col === n - 1 ? step(cols, from, 'Down') : { col: n - 1, row: best(cols[n - 1]) });
/** Where you start: on what they would do next, or else on what they do now. */
export function first(cols: readonly Column[]): At {
  for (let col = 0; col < cols.length; col++) { const row = cols[col].picks.findIndex((p) => p.tip); if (row >= 0) return { col, row }; }
  return { col: 0, row: cols.length ? best(cols[0]) : 0 };
}
