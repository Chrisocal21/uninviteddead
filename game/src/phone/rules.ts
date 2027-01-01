/** Your phone. There is nobody left to call, so it tells the time, takes photos and keeps notes. Pure rules, no page. */
import { DAWN, NIGHTFALL, clockText, leftText, turn } from '../life/needs';
import { ours } from '../world/names';
import { moonPhase } from '../land/world/clock';

/** Percent in it on the first day. */
export const FIRST = 62;
/** Percent a minute (a game hour) in your pocket, with the screen on, and with the camera up; and what one photo costs. Chris (Dec 30, 2026): it has to run out, so you need power. Full, it lasts about four days in your pocket. */
export const USES = { off: 1, screen: 4, camera: 8 } as const, SHOT = 0.5;
/** Percent a minute on a charger: in a truck with the engine on, or this near a running generator (m). */
export const CHARGES = 30, NEAR = 3;
/** From here on it warns you. */
export const LOW = 15;
export type Showing = keyof typeof USES;
/** What is in it `dt` seconds later. */
export const after = (left: number, dt: number, what: Showing, plugged: boolean) => Math.min(100, Math.max(0, left + ((plugged ? CHARGES : 0) - USES[what]) * (dt / 60)));
export const batteryOf = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : FIRST);
/** 0.4 is 1%: it says 0 only once it is dead. */
export const percent = (left: number) => `${Math.ceil(left - 1e-9)}%`;

export type AppId = 'camera' | 'photos' | 'notes' | 'map' | 'weather' | 'calls';
/** In the order they are on the home screen. */
export const APPS: { id: AppId; name: string }[] = [{ id: 'camera', name: 'Camera' }, { id: 'photos', name: 'Photos' }, { id: 'notes', name: 'Notes' }, { id: 'map', name: 'Map' }, { id: 'weather', name: 'Weather' }, { id: 'calls', name: 'Phone' }];

/** When and where something was photographed or written down. */
export type When = { id: number; day: number; hour: number; town: string };
export const stamp = (w: { day: number; hour: number }) => `Day ${w.day}, ${clockText(w.hour)}`;
/** The most photos it holds. When it is full you throw one away yourself: nothing goes by itself. */
export const PHOTOS = 24;
/** How much closer the camera can see. */
export const ZOOMS = [1, 2, 4] as const;
export const zoomed = (now: number, by: number) => ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, ZOOMS.indexOf(now as 1) + by))];
/** The camera sees this much, up and down (degrees), this close in. */
export const lensAt = (zoom: number, wide = 62) => (Math.atan(Math.tan((wide * Math.PI) / 360) / zoom) * 360) / Math.PI;

export type Note = When & { text: string };
/** The most notes, and the most letters in one. */
export const NOTES = 40, LETTERS = 600;
const newId = (all: readonly { id: number }[]) => all.reduce((m, n) => Math.max(m, n.id), 0) + 1;
/** A new one, on top; or null if there is no room. */
export const begin = (all: Note[], at: Omit<When, 'id'>): Note | null => { if (all.length >= NOTES) return null; const n = { id: newId(all), ...at, text: '' }; all.unshift(n); return n; };
export const nextId = newId;
/** Its first line, for the list. */
export const heading = (text: string) => { const first = text.split('\n').map((l) => l.trim()).find(Boolean) ?? ''; return !first ? 'Empty note' : first.length > 34 ? `${first.slice(0, 33).trimEnd()}...` : first; };
/** What was kept, as far as it makes sense. */
export function notesOf(v: unknown): Note[] {
  const seen = new Set<number>();
  return (Array.isArray(v) ? v : []).slice(0, NOTES).flatMap((n): Note[] => {
    const { id, day, hour, town, text } = (n && typeof n === 'object' ? n : {}) as Record<string, unknown>;
    if (typeof text !== 'string' || typeof id !== 'number' || !Number.isInteger(id) || seen.has(id)) return []; seen.add(id);
    return [{ id, day: typeof day === 'number' && day >= 1 ? Math.floor(day) : 1, hour: typeof hour === 'number' && hour >= 0 && hour < 24 ? hour : 0, town: typeof town === 'string' ? ours(town).slice(0, 40) : '', text: text.slice(0, LETTERS) }];
  });
}
type Store = Pick<Storage, 'getItem' | 'setItem'>;
const KEY = 'uninvited-dead:notes';
export const loadNotes = (store: Store | null): Note[] => { try { return notesOf(JSON.parse(store?.getItem(KEY) ?? '[]')); } catch { return []; } };
/** Empty ones are not kept. False if the browser would not keep them. */
export const keepNotes = (store: Store | null, all: readonly Note[]) => { try { if (!store) return false; store.setItem(KEY, JSON.stringify(all.filter((n) => n.text.trim()))); return true; } catch { return false; } };

const MOONS = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
/** What it can work out without the network: the sun and the moon. */
export function almanac(hours: number) {
  const { night, left } = turn(((hours % 24) + 24) % 24);
  return { night, next: `${night ? 'First light' : 'Dark'} in ${leftText(left)}`, light: clockText(DAWN), dark: clockText(NIGHTFALL), moon: MOONS[Math.round(moonPhase(hours) * 8) % 8] };
}

/** The phone itself (m): how tall, wide and thick, and how wide the rim of its case is. */
export const BODY = { tall: 0.15, wide: 0.076, deep: 0.0115, rim: 0.0046, round: 0.0115 };
export type Box = { left: number; top: number; wide: number; tall: number };
/** Where it is on the page (px): left of the middle, so you still see what comes at you. */
export function boxOn(w: number, h: number): Box {
  const tall = Math.min(h * 0.82, (w * 0.46 * BODY.tall) / BODY.wide), wide = (tall * BODY.wide) / BODY.tall;
  return { left: Math.max(w * 0.02, Math.min(w * 0.34, w / 2 - wide * 0.75) - wide / 2), top: h * 0.47 - tall / 2, wide, tall };
}
/** The middle of its glass in front of your eye (m), so that it lies right under that box. `fov`: up and down, in degrees. `scale`: hands and what they hold are drawn this much bigger. `up`: 0 out of sight, 1 there. */
export function heldAt(b: Box, w: number, h: number, fov: number, scale: number, up = 1) {
  const t = Math.tan((fov * Math.PI) / 360), far = (BODY.tall * scale * h) / (2 * t * b.tall), m = (2 * t * far) / h;
  return { x: (b.left + b.wide / 2 - w / 2) * m, y: -(b.top + b.tall / 2 + (1 - up) * h - h / 2) * m, z: -far };
}
