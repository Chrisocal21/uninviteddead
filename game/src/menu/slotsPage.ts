/** Your games, side by side (`save/slots.ts`): the same page to begin a new one in an empty place and to go on with an old one. */
import { HEROES } from '../friend/duo';
import { ago, type Slot } from '../save/slots';
import { TOWNS } from '../world/places';
import { make, press } from './pages';
import { when } from './rules';

/** What a place says: a headline, and lines under it. `fresh`: you are looking for somewhere to begin. */
export function told(s: Slot, fresh: boolean, now: number): { name: string; lines: string[] } {
  if (!s.save) return { name: 'Empty', lines: [fresh ? 'Start here' : 'No game here yet'] };
  const { who, hours, place } = s.save, last = ago(s.played, now); return { name: HEROES[who].name, lines: [when(hours), TOWNS[place].name, ...(last ? [`Last played: ${last.toLowerCase()}`] : [])] };
}
/** You can press it: an empty place to begin in, or a game to go on with. */
export const open = (s: Slot, fresh: boolean) => (s.save === null) === fresh;
export const lead = (all: readonly Slot[], fresh: boolean) => (!fresh ? 'Pick the game you want to go on with.' : all.some((s) => !s.save) ? 'Pick an empty place. Your other games stay as they are.' : 'All five places are taken. Delete a game you no longer want to make room.');

export function createSlotsPage(root: HTMLElement, on: { all(): Slot[]; pick(n: number, fresh: boolean): void; drop(n: number): void }) {
  let fresh = true, asking: number | null = null;
  const draw = (at?: string) => {
    const all = on.all(), now = Date.now(); root.replaceChildren(); make('p', root, lead(all, fresh), 'more').setAttribute('role', 'status'); const list = make('ol', root); let first: HTMLElement | null = null;
    for (const s of all) {
      const li = make('li', list, '', s.save ? '' : 'empty'), { name, lines } = told(s, fresh, now), b = press(li, '', () => on.pick(s.n, fresh)), free = open(s, fresh); b.className = 'game'; b.disabled = !free; b.id = `slot-${s.n}`;
      if (s.save) { const pic = make('img', b); pic.alt = ''; pic.width = 320; pic.height = 180; pic.src = s.picture ?? `${import.meta.env.BASE_URL}assets/players/${s.save.who}.webp`; } else make('i', b, String(s.n));
      const text = make('span', b, '', 'about'); make('b', text, `${s.n}. ${name}`); for (const l of lines) make('span', text, l); if (free) first ??= b;
      if (!s.save) continue;
      if (asking !== s.n) { const d = press(li, 'Delete', () => { asking = s.n; draw(`#keep-${s.n}`); }); d.id = `drop-${s.n}`; d.setAttribute('aria-label', `Delete game ${s.n}`); continue; }
      const q = make('div', li, '', 'ask'); make('p', q, 'Delete this game for good? Its photos and notes go too.'); const k = press(q, 'Keep it', () => { asking = null; draw(`#drop-${s.n}`); }); k.id = `keep-${s.n}`; press(q, 'Delete', () => { asking = null; on.drop(s.n); draw(); }).className = 'sure';
    }
    const to = first as HTMLElement | null; if (to) to.dataset.first = ''; if (at !== undefined || root.offsetParent) (root.querySelector<HTMLElement>(at || '[data-first]') ?? root.querySelector('button:enabled') as HTMLElement | null)?.focus({ preventScroll: true });
  };
  return { show(toBegin: boolean) { fresh = toBegin; asking = null; draw(); } };
}
