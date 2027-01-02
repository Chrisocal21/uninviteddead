/**
 * The page at /wiki. The start page is the way in: how to play, and a button for everything else. Behind the buttons are the guides (`guides.ts`), the catalog of all there is (`entries.ts`), and what comes next with the pictures (`extras.ts`).
 * What comes in which month is not here: that is the page at /roadmap. It looks like that page, and like the pause menu of the game.
 */
import '../roadmap/page.css';
import './page.css';
import { $, fold, make } from '../roadmap/shared';
import { TABS, entries, groupsOf, pieces, search, type Entry, type Tab } from './entries';
import { partsInto, picturesInto, todayInto } from './extras';
import { GUIDES, type Guide } from './guides';

const all = entries(), by = new Map(all.map((e) => [e.id, e])), count = (t: Tab) => all.filter((e) => e.tab === t && !e.off && !e.planned).length;
type Page = 'start' | 'guides' | Tab | 'next' | 'pictures';
const PAGES: Record<Page, string> = { start: 'Start', guides: 'How to play', ...TABS, next: 'What’s next', pictures: 'Pictures' }, tabs = new Map<Page, HTMLButtonElement>(), list = $('#list'), groups = $('#groups'), box = $<HTMLInputElement>('#find input');
/** The buttons on the start page: a picture, and what is behind it. */
const DOORS: { to: string; name: string; text: string; picture: string }[] = [
  { to: '#guides', name: 'How to play', text: 'Your first steps, the controls, and how to stay alive', picture: 'doorway' }, { to: '#food', name: 'Food', text: `${count('food')} things to eat, drink and cook with`, picture: 'kitchen' }, { to: '#things', name: 'Things', text: `${count('things')} materials, tools and pieces of gear`, picture: 'lamplight' },
  { to: '#weapons', name: 'Weapons', text: `${count('weapons')} guns, blades, rounds and parts`, picture: 'hunting-rifle' }, { to: '#building', name: 'Building', text: 'What you can make for your camp and your home', picture: 'boarded-up' }, { to: '#nature', name: 'Nature', text: 'Animals, gardens and what grows wild', picture: 'valley' },
  { to: '#next', name: 'What’s next', text: 'What is being worked on, and how far each part is', picture: 'campfire' }, { to: '#pictures', name: 'Pictures', text: 'Out of the game', picture: 'main-street' }, { to: '/roadmap', name: 'The roadmap', text: 'Month by month, and the years after that', picture: 'highway' },
];
let page: Page = 'start', group = '';

/** Words, with what has an entry of its own as a link. */
const told = (into: Element, text: string) => { for (const p of pieces(text)) { if (p.to && by.has(p.to)) make('a', into, p.text).href = `#${p.to}`; else into.append(p.text); } };
const lines = (into: Element, texts: string[], head = '') => { if (!texts.length) return; if (head) make('h4', into, head); const ul = make('ul', into); for (const t of texts) told(make('li', ul), t); };
/** One that opens. The address keeps the open one, so it can be sent to somebody. */
const opens = (into: Element, id: string, name: string, tag = '') => { const d = make('details', into), sum = make('summary', d); d.id = `e-${id}`; d.name = 'entry'; make('h3', sum, name); if (tag) make('small', sum, tag, 'tag'); sum.append(fold()); d.addEventListener('toggle', () => { if (d.open && location.hash !== `#${id}`) history.replaceState(null, '', `#${id}`); }); return make('div', d, '', 'body'); };
function card(e: Entry, into: Element) {
  const body = opens(into, e.id, e.name, e.planned ? 'Planned' : e.off ? 'Not yet' : ''); if (e.about) make('p', body, e.about);
  if (e.facts.length) { const dl = make('dl', body); for (const [k, v] of e.facts) { const q = make('div', dl); make('dt', q, k); make('dd', q, v); } }
  lines(body, e.get, 'How to get it'); lines(body, e.use, 'What it is for');
}
function guide(g: Guide, into: Element) {
  const body = opens(into, g.id, g.name); make('p', body, g.about);
  for (const p of g.parts) { if (p.head) make('h4', body, p.head); if (p.rows) { const t = make('dl', body, '', 'rows'); for (const [k, v] of p.rows) { const q = make('div', t); make('dt', q, k); make('dd', q, v); } } if (p.lines) lines(body, p.lines); }
}
const grid = (es: readonly Entry[]) => { const g = make('div', list, '', 'grid'); for (const e of es) card(e, g); };
const words = (g: Guide) => `${g.name} ${g.about} ${g.parts.flatMap((p) => [p.head ?? '', ...(p.rows ?? []).flat(), ...(p.lines ?? [])]).join(' ')}`.toLowerCase();

const DRAW: Record<Exclude<Page, Tab>, () => void> = {
  start() { const ul = make('ul', list, '', 'doors'); for (const d of DOORS) { const a = make('a', make('li', ul)); a.href = d.to; const img = make('img', a); img.alt = ''; img.width = 720; img.height = 405; img.src = `/assets/roadmap/${d.picture}-small.webp`; make('b', a, d.name); make('span', a, d.text); } },
  guides() { const g = make('div', list, '', 'grid'); for (const q of GUIDES) guide(q, g); },
  next() { todayInto(list); const soon = all.filter((e) => e.planned); if (soon.length) { make('h2', list, 'Worked out, and not in the game yet'); grid(soon); } make('h2', list, 'How far every part is'); partsInto(list); const p = make('p', list, 'What comes in which month is on ', 'note'); make('a', p, 'the roadmap').href = '/roadmap'; p.append('.'); },
  pictures() { picturesInto(list); },
};
function show() {
  const q = box.value.trim(); list.replaceChildren(); groups.replaceChildren(); for (const [p, b] of tabs) { b.setAttribute('aria-selected', String(!q && p === page)); if (!q && p === page) b.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  if (q) { const hits = search(all, q), ask = q.toLowerCase().split(/\s+/), how = GUIDES.filter((g) => ask.every((w) => words(g).includes(w))), n = hits.length + how.length; make('h2', list, n ? `${hits.length === 60 ? 'The first 60' : n} for “${q}”` : `Nothing for “${q}”`); if (n) { const g = make('div', list, '', 'grid'); for (const e of hits) card(e, g); for (const h of how) guide(h, g); } return; }
  if (!(page in TABS)) return DRAW[page as Exclude<Page, Tab>]();
  const tab = page as Tab, names = groupsOf(all, tab); if (!names.includes(group)) group = names[0];
  for (const n of names) { const b = make('button', groups, n); b.type = 'button'; make('i', b, String(all.filter((e) => e.tab === tab && e.group === n).length)); b.setAttribute('aria-pressed', String(n === group)); b.onclick = () => { group = n; history.replaceState(null, '', `#${tab}`); show(); }; }
  const here = all.filter((e) => e.tab === tab && e.group === group).sort((a, b) => Number(!!a.planned) - Number(!!b.planned)); if (here.length && here.every((e) => e.off)) make('p', list, 'Built, and switched off for now. First you live in what you find.', 'note'); grid(here);
}
/** Opens what the address says: a page, one thing wherever it stands, a guide, or a part of the game. */
function go() {
  const to = decodeURIComponent(location.hash.slice(1)), e = by.get(to); box.value = '';
  if (e) { page = e.tab; group = e.group; } else if (GUIDES.some((g) => g.id === to)) page = 'guides'; else if (to.startsWith('part-')) page = 'next'; else if (to in PAGES) { page = to as Page; group = ''; } else page = 'start';
  show(); const d = document.getElementById(to.startsWith('part-') ? to : `e-${to}`); if (d instanceof HTMLDetailsElement) { d.open = true; d.scrollIntoView({ block: 'center' }); d.querySelector('summary')?.focus({ preventScroll: true }); } else { $('main').scrollTop = 0; if (scrollY > $('#tabs').offsetTop) scrollTo(0, $('#tabs').offsetTop - 8); }
}
for (const [p, name] of Object.entries(PAGES) as [Page, string][]) { const b = make('button', $('#tabs'), name); b.type = 'button'; b.role = 'tab'; b.setAttribute('aria-controls', 'list'); b.onclick = () => { if (location.hash === `#${p}`) go(); else location.hash = p; }; tabs.set(p, b); }
box.addEventListener('input', show); addEventListener('hashchange', go); go();
