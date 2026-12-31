/** Your companion's page: how they are and what they do, the same switches as in the small menu over the game, and both packs on a leaf of their own. Nothing to read through. */
import type { Column, Pick } from '../friend/menu';
import { drawColumns } from '../hud/mateMenu';
import type { Thumbs } from '../hud/thumbs';
import { again, drawTrade, make, press, type Trade } from './pages';

export type MateNow = {
  name: string; picture: string; /** Out of 100. */ health: number; facts: [string, string][];
  /** What they would do next, in their own words: one line. */ says: string; cols: Column[]; trade: Trade;
} | { nobody: string; /** Instead of "Nobody yet". */ title?: string };
const LEAVES = { orders: 'Orders', packs: 'Packs' } as const;

/** `act`: does it, and gives back what to say about it. */
export function createMatePage(root: HTMLElement, look: () => MateNow, act: (p: Pick) => string, thumbs: Thumbs) {
  let leaf: keyof typeof LEAVES = 'orders', all = true;
  const show = (said = '') => again(root, () => {
    const n = look(); if ('nobody' in n) { make('h3', root, n.title ?? 'Nobody yet', 'big'); make('p', root, n.nobody); return; }
    const page = make('div', root, '', 'mate'), who = make('div', page, '', 'who'), main = make('div', page, '', 'asks');
    const pic = make('img', who); pic.src = n.picture; pic.alt = ''; pic.width = 510; pic.height = 660;
    make('h3', who, n.name, 'big'); const bar = make('div', who, '', `life${n.health < 40 ? ' low' : ''}`); bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', `Health ${n.health}%`); make('b', bar).style.width = `${n.health}%`;
    const facts = make('dl', who); for (const [k, v] of n.facts) { make('dt', facts, k); make('dd', facts, v); }
    const tabs = make('div', main, '', 'leaves'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', n.name);
    for (const l of Object.keys(LEAVES) as (keyof typeof LEAVES)[]) { const b = press(tabs, LEAVES[l], () => { leaf = l; show(); }); b.classList.toggle('on', l === leaf); b.setAttribute('aria-pressed', String(l === leaf)); }
    const note = make('p', main, said, 'note'); note.setAttribute('role', 'status');
    if (leaf === 'packs') { drawTrade(main, n.trade, thumbs, { all, set: (v) => { all = v; }, show, root }); return; }
    if (n.says) make('p', main, `\u201c${n.says}\u201d`, 'says');
    drawColumns(main, n.cols, (p) => show(p.no ?? act(p)));
  });
  return { show: () => show(), /** Which leaf is up the next time. */ turn(to: keyof typeof LEAVES) { leaf = to; } };
}
