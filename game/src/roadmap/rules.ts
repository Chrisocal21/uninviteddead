/** The list behind /roadmap: what it may say, and what the page works out from it. Pure rules, no page. The list itself is `roadmap.json`; the page is `page.ts`. */
/** `built`: finished and tested, and not in the live game yet. */
export type State = 'done' | 'built' | 'now' | 'next' | 'later' | 'parked';
export type Item = { name: string; state: State; /** The day it was last worked on. */ when?: string };
/** The vanilla game comes first. What Chris calls a DLC comes after it. */
export type Part = 'vanilla' | /** Part of the game as well, and only switched on once the base game is right. */ 'after' | 'dlc' | 'hold';
export const PARTS: Record<Part, string> = { vanilla: 'The base game', after: 'Switched on later', dlc: 'The DLCs', hold: 'On hold' };
/** One day of the short plan at the top. */
export type Day = { day: string; name: string; about: string; items: { name: string; state: State }[] };
/** One year of the long plan: what stands at the end of it, and the steps there. Their order counts, each needs the one above it. */
export type Step = { name: string; why: string; items: { name: string; state: State }[] };
/** One month: what can be played at the end of it. `blocks`: its first and its second half, or the whole month in one. The month you are in has two, the ones further off have one. */
export type Month = { /** "2027-01". */ month: string; picture: string; name: string; goal: string; blocks: { name: string; state: State }[][] };
/** The year that is close goes by months, the ones after it by steps. */
export type Year = { year: number; /** A file in `public/assets/roadmap`. */ picture: string; name: string; goal: string; steps?: Step[]; months?: Month[] };
/** A picture for the wall. The file is in `public/assets/roadmap`, in two sizes (tools/assets/road_pictures.py). */
export type Picture = { file: string; title: string; text: string; day: string };
export type Stretch = { id: string; name: string; part: Part; about: string; /** An estimate of what is built. */ percent: number; worked: string | null; state: Exclude<State, 'done'> | 'done'; items: Item[] };
export type Roadmap = { /** When somebody last changed this list, Pacific time. */ updated: string; plan: Day[]; years: Year[]; pictures: Picture[]; stretches: Stretch[] };
export const SAYS: Record<State, string> = { done: 'Done', built: 'Built, goes live next', now: 'Being worked on', next: 'Next', later: 'Later', parked: 'On hold' };

/** All there is to tick in a year, or in a month. */
export const allOf = (y: Year): { name: string; state: State }[] => [...(y.months ?? []).flatMap((m) => m.blocks.flat()), ...(y.steps ?? []).flatMap((s) => s.items)];
const WHOLE = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "January". */
export const monthText = (m: string): string => WHOLE[Number(m.slice(5, 7)) - 1] ?? '';
/** "January 1 to 15" for the first half of a month, and nothing for a month in one piece. */
export const halfText = (m: string, half: number, of: number): string => of < 2 ? '' : `${monthText(m)} ${half ? `16 to ${new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0)).getUTCDate()}` : '1 to 15'}`;
/** Which month to show first: the one it is, or the nearest one there is. */
export const monthNow = (months: Month[], today: string): number => { const i = months.findIndex((m) => m.month >= today.slice(0, 7)); return i < 0 ? months.length - 1 : i; };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
/** "Dec 30, 2026". */
export const dayText = (d: string): string => { const m = DAY.exec(d.slice(0, 10)); return m ? `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}` : ''; };
/** "11:45 PM". */
export const clockText = (d: string): string => { const m = /(\d{2}):(\d{2})$/.exec(d); if (!m) return ''; const h = Number(m[1]); return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`; };
/** How much of the base game is built. What is switched on later, the DLCs and what is on hold do not count. */
export const wholeWay = (r: Roadmap): number => { const all = r.stretches.filter((s) => s.part === 'vanilla'); return Math.round(all.reduce((n, s) => n + s.percent, 0) / Math.max(1, all.length)); };
/** How many boxes are ticked, and of how many: finished or built. */
export const ticked = (items: { state: State }[]): [number, number] => [items.filter((i) => i.state === 'done' || i.state === 'built').length, items.length];
/** The days of the short plan that are not over yet, two at most. When all of them are over, the last one. */
export const coming = (plan: Day[], today: string): Day[] => { const ahead = plan.filter((p) => p.day >= today); return (ahead.length ? ahead : plan.slice(-1)).slice(0, 2); };
/** The list that came with the page, or a newer one from outside. A newer one counts only when nothing is wrong with it and every picture it asks for is here already: pictures come with the page. */
export function newest(own: Roadmap, other: unknown): Roadmap {
  try {
    const o = other as Roadmap, here = new Set([...own.pictures.map((p) => p.file), ...own.years.map((y) => y.picture), ...own.years.flatMap((y) => (y.months ?? []).map((m) => m.picture))]);
    if (!(o.updated > own.updated) || faults(o).length || !o.years.every((y) => here.has(y.picture) && (y.months ?? []).every((m) => here.has(m.picture)))) return own;
    return { ...o, pictures: own.pictures };
  } catch { return own; }
}
/** What is wrong with it, in words, or nothing. A test reads this, so a slip in the list never reaches the page. */
export function faults(r: Roadmap): string[] {
  const out: string[] = [], ids = new Set<string>(), day = (d: string | null | undefined) => d == null || (DAY.test(d) && !Number.isNaN(Date.parse(d)));
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(r.updated)) out.push('"updated" is not a day and a time');
  for (const p of r.plan) { if (!DAY.test(p.day)) out.push(`${p.name}: "${p.day}" is not a day`); if (!p.items.length) out.push(`${p.name} has nothing in it`); for (const i of p.items) if (!SAYS[i.state]) out.push(`${i.name}: no such state`); }
  r.years.forEach((y, i) => { if (i && y.year !== r.years[i - 1].year + 1) out.push(`${y.year} does not follow ${r.years[i - 1].year}`); if (!y.goal) out.push(`${y.year} has no goal`); if (!y.picture) out.push(`${y.year} has no picture`); if (!allOf(y).length) out.push(`${y.year} has nothing in it`); (y.months ?? []).forEach((m, k) => { if (m.month !== `${y.year}-${String(k + 1).padStart(2, '0')}`) out.push(`${m.month} is in the wrong place in ${y.year}`); if (!m.goal || !m.picture) out.push(`${m.month} has no goal or no picture`); if (!m.blocks.length || m.blocks.length > 2 || m.blocks.some((b) => !b.length)) out.push(`${m.month}: one or two halves, and something in each`); for (const x of m.blocks.flat()) if (!SAYS[x.state]) out.push(`${x.name}: no such state`); }); const twice = allOf(y).map((x) => x.name).find((n, k, all) => all.indexOf(n) !== k); if (twice) out.push(`${twice} is in ${y.year} twice`); for (const t of y.steps ?? []) { if (!t.why) out.push(`${y.year}, ${t.name}: say why it comes here`); if (!t.items.length) out.push(`${y.year}, ${t.name} has nothing in it`); for (const x of t.items) if (!SAYS[x.state]) out.push(`${x.name}: no such state`); } });
  const files = new Set<string>(); for (const p of r.pictures) { if (!/^[a-z0-9-]+$/.test(p.file)) out.push(`"${p.file}" is not a file name`); if (files.has(p.file)) out.push(`${p.file} is there twice`); files.add(p.file); if (!p.title || !p.text) out.push(`${p.file} has no title or no text`); if (!DAY.test(p.day)) out.push(`${p.file}: "${p.day}" is not a day`); }
  r.stretches.forEach((s, i) => { if (!PARTS[s.part]) out.push(`${s.name}: no such part`); if ((s.part === 'hold') !== (s.state === 'parked')) out.push(`${s.name}: on hold in one place and not in the other`); if (i && Object.keys(PARTS).indexOf(s.part) < Object.keys(PARTS).indexOf(r.stretches[i - 1].part)) out.push(`${s.name} is in the wrong place in the list`); });
  for (const s of r.stretches) {
    if (ids.has(s.id)) out.push(`${s.id} is there twice`); ids.add(s.id); if (!Number.isInteger(s.percent) || s.percent < 0 || s.percent > 100) out.push(`${s.name}: ${s.percent} is not a percentage`); if (!SAYS[s.state]) out.push(`${s.name}: no such state`);
    if (!day(s.worked)) out.push(`${s.name}: "${s.worked}" is not a day`); if (!s.items.length) out.push(`${s.name} has nothing in it`); if (s.state === 'now' && !s.items.some((i) => i.state === 'now')) out.push(`${s.name} is being worked on, but nothing in it is`);
    for (const i of s.items) { if (!SAYS[i.state]) out.push(`${i.name}: no such state`); if (!day(i.when)) out.push(`${i.name}: "${i.when}" is not a day`); if ((i.state === 'done' || i.state === 'built' || i.state === 'now') && !i.when) out.push(`${i.name}: say when it was last worked on`); if (s.worked && i.when && i.when > s.worked) out.push(`${s.name}: "${i.name}" is newer than the stretch it belongs to`); }
  }
  return out;
}
