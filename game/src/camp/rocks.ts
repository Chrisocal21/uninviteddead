/** Breaking stones off a rock with a pickaxe. Pure rules, no drawing. */
import type { Pt } from '../land/valley/types';
import { ON_ROCK } from './numbers';

/** How many stones are in a rock that is so thick (m, from its middle). */
export const stonesIn = (r: number) => { const { least, most, small, big } = ON_ROCK, k = Math.min(1, Math.max(0, (r - small) / (big - small))); return Math.round(least + (most - least) * k); };
/** What it is called among the places that have been picked, once there is nothing more in it. */
export const rockKey = (p: Pt) => `rock:${p.x.toFixed(1)},${p.z.toFixed(1)}`;
/** The blow lands: what comes loose, and what is still in it. `room`: how many you can carry. */
export const chip = (within: number, room: number) => { const got = Math.min(ON_ROCK.each, within, room); return { got, within: within - got }; };
