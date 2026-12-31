/** What the years broke: about every third window. Which ones, how it looks, and what an old save has to say about it. Pure rules, no drawing (`shards.ts` draws what is left of them). */
import { sdPolygon } from '../land/valley/geom';
import type { Pt } from '../land/valley/types';
import { spotOf, type Piece, type Worn } from '../build/pieces';
import { happened, luck, type Years } from './age';

/** So many of all windows after all eighteen years, and more of them where something fell. */
export const SHARE = 1 / 3; const FELL = 1.6;
/** Did this window lose its glass? `y`: its sill over the floor of the house, so the ones over each other have luck of their own. */
export const lost = (years: Years | undefined, x: number, z: number, y: number) => !!years && years.fate !== 'kept' && happened(years.age, luck(x, z, `window ${Math.round(y / 2.9)}`), SHARE * (years.fate === 'fallen' ? FELL : 1));
/** How a window looks that has nothing but a painted room behind it. `shut`: broken, and nailed up from inside. `gapes`: a hole. */
export type Pane = 'whole' | 'cracked' | 'shut' | 'gapes';
/** Sills over this are upstairs (m): nobody gets up there, so there it may gape. Down here a hole you cannot get through would be a lie. */
const UPSTAIRS = 2.3;
export function paneOf(years: Years | undefined, x: number, z: number, y: number): Pane {
  if (!lost(years, x, z, y)) return 'whole'; const how = luck(x, z, `broken ${Math.round(y / 2.9)}`);
  return y < UPSTAIRS ? (how < 0.76 ? 'shut' : 'cracked') : how < 0.86 ? 'gapes' : 'cracked';
}
/** Does a rag of a curtain hang out of this one? Out of about every eighth of them, and only where there is a hole: `share` of those. Within a few steps along a wall only one spot in three may have one, so they never hang in a row. */
export function blown(x: number, z: number, share = 0.125) { const along = (x + z) / 7, part = Math.floor(along); return Math.floor((along - part) * 3) === Math.floor(luck(part, 0, 'curtain') * 3) && luck(x, z, 'curtain') < share * 3; }

/** What a save has under `houses` once it knows that windows broke over the years: no window or door has this name. */
export const SINCE = 'years', KNOWS = [1, 0, 0];
export const sinceNow = (houses: Worn) => SINCE in houses;
/** What somebody leaves where they live, out of a save. */
type Traces = { home: Pt; unslept?: true; rolls: Pt[]; boxes: Pt[]; things: Pt[]; built: number[][]; houses: Worn };
/** How far from the walls it still counts (m). */
const BY = 2.5;
/** Does somebody live in the house on this outline? They slept there, put something down, built on to it, or had a window or a door broken. A door that was only opened says nothing. */
export function lives(outline: Pt[], s: Traces): boolean {
  const beaten = Object.entries(s.houses).flatMap(([k, v]) => { const [x, , z] = (k.split(':')[1] ?? '').split(',').map(Number); return v[1] > 0 || v[2] > 0 ? [{ x, z }] : []; }).filter((p) => Number.isFinite(p.x) && Number.isFinite(p.z));
  return [...(s.unslept ? [] : [s.home]), ...s.rolls, ...s.boxes, ...s.things, ...s.built.map((r) => ({ x: r[1], z: r[3] })), ...beaten].some((p) => sdPolygon(p, outline) < BY);
}
/** Every window of a house the way it was before the years counted, as a save would tell it. */
export const whole = (pieces: Piece[]): Worn => Object.fromEntries(pieces.filter((p) => p.lost).map((p) => [spotOf(p), [0, 0, 0]]));
