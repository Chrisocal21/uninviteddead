/** The page at /gamewiki. It looks like the roadmap beside it, and like the pause menu of the game: tabs along the top, kinds below them, and every thing opens where it stands. What is on it comes from `entries.ts`. */
import '../roadmap/page.css';
import './page.css';
import { ours } from '../world/names';
import data from '../roadmap/roadmap.json';
import { monthText, type Roadmap } from '../roadmap/rules';
import { TABS, entries, groupsOf, pieces, search, type Entry, type Tab } from './entries';

const all = entries(), by = new Map(all.map((e) => [e.id, e])), road = data as Roadmap;
const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!;
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, into?: Element | null, text = '', cls = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; into?.append(e); return e; };
const NS = 'http://www.w3.org/2000/svg', fold = () => { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'mark fold'); p.setAttribute('d', 'M3.5 6l4.5 4.5L12.5 6'); s.append(p); return s; };
type Page = Tab | 'planned';
const PAGES: Record<Page, string> = { ...TABS, planned: 'Planned' }, tabs = new Map<Page, HTMLButtonElement>(), list = $('#list'), groups = $('#groups'), box = $<HTMLInputElement>('#find input');
let page: Page = 'food', group = '';

/** Words, with what has an entry of its own as a link. */
const told = (into: Element, text: string) => { for (const p of pieces(text)) { if (p.to && by.has(p.to)) { const a = make('a', into, p.text); a.href = `#${p.to}`; } else into.append(p.text); } };
const row = (into: Element, name: string, texts: string[]) => { if (!texts.length) return; make('h4', into, name); const ul = make('ul', into); for (const t of texts) told(make('li', ul), t); };
function card(e: Entry, into: Element): HTMLDetailsElement {
  const d = make('details', into), sum = make('summary', d); d.id = `e-${e.id}`; d.name = 'entry'; make('h3', sum, e.name); if (e.planned) make('small', sum, 'Planned', 'plan');
  sum.append(fold()); const body = make('div', d, '', 'body'); if (e.about) make('p', body, e.about);
  if (e.facts.length) { const dl = make('dl', body); for (const [k, v] of e.facts) { const q = make('div', dl); make('dt', q, k); make('dd', q, v); } }
  row(body, 'How to get it', e.get); row(body, 'What it is for', e.use); d.addEventListener('toggle', () => { if (d.open && location.hash !== `#${e.id}`) history.replaceState(null, '', `#${e.id}`); }); return d;
}
const grid = (es: readonly Entry[]) => { const g = make('div', list, '', 'grid'); for (const e of es) card(e, g); };

/** What is not there yet: first the things that are all worked out, then the months of the roadmap with what is still open in them. */
function planned() {
  const soon = all.filter((e) => e.planned); if (soon.length) { make('h2', list, 'Worked out, and not in the game yet'); grid(soon); }
  make('h2', list, 'On the roadmap'); const g = make('div', list, '', 'grid');
  for (const m of road.years.flatMap((y) => y.months ?? [])) { const open = m.blocks.flat().filter((i) => i.state !== 'done' && i.state !== 'built'); if (!open.length) continue; const d = make('details', g), sum = make('summary', d), body = make('div', d, '', 'body'); d.name = 'entry'; make('h3', sum, `${monthText(m.month)}: ${ours(m.name)}`); make('small', sum, `${open.length}`); sum.append(fold()); make('p', body, ours(m.goal)); const ul = make('ul', body); for (const i of open) make('li', ul, ours(i.name)); }
}
function show() {
  const q = box.value.trim(); list.replaceChildren(); groups.replaceChildren(); for (const [p, b] of tabs) b.setAttribute('aria-selected', String(!q && p === page));
  if (q) { const hits = search(all, q); make('h2', list, hits.length ? `${hits.length === 60 ? 'The first 60' : hits.length} for “${q}”` : `Nothing for “${q}”`); grid(hits); return; }
  if (page === 'planned') return planned();
  const names = groupsOf(all, page); if (!names.includes(group)) group = names[0];
  for (const n of names) { const b = make('button', groups, n); b.type = 'button'; make('i', b, String(all.filter((e) => e.tab === page && e.group === n).length)); b.setAttribute('aria-pressed', String(n === group)); b.onclick = () => { group = n; history.replaceState(null, '', location.pathname); show(); }; }
  grid(all.filter((e) => e.tab === page && e.group === group).sort((a, b) => Number(!!a.planned) - Number(!!b.planned)));
}
/** Opens the one in the address, wherever it stands. */
function go() {
  const e = by.get(decodeURIComponent(location.hash.slice(1))); if (!e) return; box.value = ''; page = e.tab; group = e.group; show();
  const d = document.getElementById(`e-${e.id}`) as HTMLDetailsElement | null; if (d) { d.open = true; d.scrollIntoView({ block: 'center' }); d.querySelector('summary')?.focus({ preventScroll: true }); }
}
for (const [p, name] of Object.entries(PAGES) as [Page, string][]) { const b = make('button', $('#tabs'), name); b.type = 'button'; b.role = 'tab'; b.setAttribute('aria-controls', 'list'); b.onclick = () => { page = p; group = ''; box.value = ''; history.replaceState(null, '', location.pathname); show(); scrollTo(0, 0); }; tabs.set(p, b); }
const now = all.filter((e) => !e.planned).length; $('#count').textContent = `${now} things in the game, ${all.length - now} more worked out.`;
box.addEventListener('input', show); addEventListener('hashchange', go); show(); go();
