/** Your companion's page: how they are, what they think comes next, and what you want of them. Both packs are on a leaf of their own, so neither is in the way of the other. */
import type { Thumbs } from '../hud/thumbs';
import { again, drawTrade, make, press, type Trade } from './pages';

export type MateNow = {
  name: string; picture: string; /** Out of 100. */ health: number; facts: [string, string][];
  /** What they think, the most pressing first, and what a press on its button does about it. */ thoughts: { say: string; label?: string; act?(): string }[];
  /** One question each: what to choose from, and in one line what that means. */ rows: { name: string; about: string; acts: { label: string; on?: boolean; act(): string }[] }[];
  trade: Trade;
} | { nobody: string; /** Instead of "Nobody yet". */ title?: string };
const LEAVES = { orders: 'Orders', packs: 'Packs' } as const;

export function createMatePage(root: HTMLElement, look: () => MateNow, thumbs: Thumbs) {
  let leaf: keyof typeof LEAVES = 'orders', all = true;
  const show = (said = '') => again(root, () => {
    const n = look(); if ('nobody' in n) { make('h3', root, n.title ?? 'Nobody yet', 'big'); make('p', root, n.nobody); return; }
    const page = make('div', root, '', 'mate'), who = make('div', page, '', 'who'), main = make('div', page, '', 'asks');
    const pic = make('img', who); pic.src = n.picture; pic.alt = ''; pic.width = 510; pic.height = 660;
    make('h3', who, n.name, 'big'); const bar = make('div', who, '', `life${n.health < 40 ? ' low' : ''}`); bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', `Health ${n.health}%`); make('b', bar).style.width = `${n.health}%`;
    const facts = make('dl', who); for (const [k, v] of n.facts) { make('dt', facts, k); make('dd', facts, v); }
    const tabs = make('div', main, '', 'leaves'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', n.name);
    for (const l of Object.keys(LEAVES) as (keyof typeof LEAVES)[]) { const b = press(tabs, LEAVES[l], () => { leaf = l; show(); }); b.classList.toggle('on', l === leaf); b.setAttribute('aria-pressed', String(l === leaf)); }
    const note = (into: HTMLElement) => make('p', into, said, 'note').setAttribute('role', 'status');
    if (leaf === 'packs') { note(main); drawTrade(main, n.trade, thumbs, { all, set: (v) => { all = v; }, show, root }); return; }
    if (n.thoughts.length) {
      const box = make('section', main, '', 'thinks'); make('h4', box, 'What now?');
      for (const t of n.thoughts) { const p = make('p', box, t.say); if (t.label && t.act) { const { act } = t, b = press(box, t.label, () => show(act())); b.className = 'does'; } else p.className = 'wide'; }
    }
    note(main);
    for (const r of n.rows) { const row = make('section', main, '', 'ask'); make('h4', row, r.name); const acts = make('div', row, '', 'picks'); for (const a of r.acts) { const b = press(acts, a.label, () => show(a.act())); if (a.on !== undefined) { b.setAttribute('aria-pressed', String(a.on)); b.classList.toggle('on', a.on); } } make('p', row, r.about); }
  });
  return { show: () => show(), /** Which leaf is up the next time. */ turn(to: keyof typeof LEAVES) { leaf = to; } };
}
