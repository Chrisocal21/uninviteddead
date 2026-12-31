/** The page at /roadmap: the plan as a road. What is built is paved, the rest is still a dotted line on the map. It reads `roadmap.json` and nothing else, and it does not load the game. */
import './page.css';
import data from './roadmap.json';
import { PARTS, SAYS, atWork, clockText, dayText, only, wholeWay, type Item, type Roadmap, type State, type Stretch } from './rules';

const road = data as Roadmap, make = <K extends keyof HTMLElementTagNameMap>(tag: K, into?: Element | null, text = '', cls = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; into?.append(e); return e; };
const $ = (id: string) => document.getElementById(id)!;
/** Small marks, drawn as lines: a tick, a cone, a signpost, a dot, a bar. */
const MARKS: Record<State, string> = { done: 'M3.5 8.5l3 3 6-7', now: 'M8 2.5l4 10.5H4zM5.6 8.8h4.8M2.5 13.5h11', next: 'M8 14V2.5M8 3.5h4l1.5 1.5L12 6.5H8', later: 'M8 8h.01', parked: 'M5.5 3.5v9M10.5 3.5v9' };
const mark = (state: State): SVGSVGElement => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('aria-hidden', 'true'); s.classList.add('mark'); p.setAttribute('d', MARKS[state]); s.append(p); return s; };

/** It points down, and up when the phase is open. */
const fold = () => { const s = mark('done'); s.classList.add('fold'); s.firstElementChild!.setAttribute('d', 'M3.5 6l4.5 4.5L12.5 6'); return s; };

$('updated').textContent = `Last changed ${dayText(road.updated)}, ${clockText(road.updated)}`;
$('whole').textContent = `About ${wholeWay(road)}% of the vanilla game is built.`; $('whole').style.setProperty('--k', String(wholeWay(road)));

/** The short plan. It says its real day too, so nobody has to guess which Thursday. */
for (const p of road.plan) { const li = make('li', $('days')), h = make('h3', li, p.name); make('time', h, dayText(p.day)).dateTime = p.day; make('p', li, p.about); const ul = make('ul', li); for (const i of p.items) { const row = make('li', ul, '', i.state); row.append(mark(i.state)); make('span', row, i.name).title = SAYS[i.state]; } }

/** The long plan: a column for each year. */
for (const y of road.years) { const li = make('li', $('years')); make('h3', li, y.name).prepend(make('b', null, String(y.year))); make('p', li, y.goal, 'goal'); const steps = make('ol', li); for (const t of y.steps) { const step = make('li', steps); make('h4', step, t.name); make('p', step, t.why); const ul = make('ul', step); for (const i of t.items) { const row = make('li', ul, '', i.state); row.append(mark(i.state)); make('span', row, i.name).title = SAYS[i.state]; } } }

const now = $('now'); for (const { stretch, items } of atWork(road)) {
  const li = make('li', now), a = make('a', li, stretch.name); a.href = `#${stretch.id}`; a.addEventListener('click', () => { pick(null); const d = document.getElementById(stretch.id)?.querySelector('details'); if (d) d.open = true; });
  make('span', li, items.map((i) => i.name).join('. ') + '.'); make('time', li, `Last worked on ${dayText(stretch.worked!)}`).dateTime = stretch.worked!;
}

const line = (into: Element, i: Item) => { const li = make('li', into, '', i.state); li.append(mark(i.state)); make('span', li, i.name); const t = make('small', li, i.when ? dayText(i.when) : SAYS[i.state]); if (i.when) t.title = `${SAYS[i.state]}, last worked on ${dayText(i.when)}`; };
const stop = (s: Stretch, open: boolean) => {
  const li = make('li', $('road'), '', `stop ${s.state}`); li.id = s.id; const way = make('div', li, '', 'way'); way.style.setProperty('--k', String(s.percent)); way.setAttribute('aria-hidden', 'true');
  const d = make('details', li), sum = make('summary', d), top = make('div', sum, '', 'top'); d.open = open; make('h3', top, s.name); make('b', top, `${s.percent}%`); const bar = make('div', sum, '', 'bar'); bar.style.setProperty('--k', String(s.percent)); bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', `${s.percent} percent built`);
  const meta = make('p', sum, '', 'meta'), tag = make('span', meta, '', `tag ${s.state}`); tag.append(mark(s.state), SAYS[s.state]); make('span', meta, s.worked ? `Last worked on ${dayText(s.worked)}` : 'Not started'); make('p', sum, s.about, 'about');
  const open_ = make('span', meta, '', 'open'); open_.append(fold()); const body = make('div', d, '', 'body'); for (const st of ['now', 'next', 'later', 'parked', 'done'] as const) { const all = s.items.filter((i) => i.state === st); if (!all.length) continue; make('h4', body, SAYS[st]); const ul = make('ul', body); for (const i of all) line(ul, i); }
};
const FILTERS: [State | null, string][] = [[null, 'Everything'], ['now', 'Being worked on'], ['next', 'Next'], ['later', 'Later'], ['done', 'Done']], buttons = new Map<State | null, HTMLButtonElement>();
function pick(state: State | null) { $('road').replaceChildren(); const all = only(road, state); let part = ''; for (const s of all) { if (s.part !== part) { part = s.part; make('li', $('road'), PARTS[s.part], 'part'); } stop(s, state !== null); } for (const [k, b] of buttons) b.setAttribute('aria-pressed', String(k === state)); $('count').textContent = state === null ? `${all.length} phases. Open one to see what is in it.` : `${all.reduce((n, s) => n + s.items.length, 0)} things in ${all.length} phases.`; }
for (const [state, name] of FILTERS) { const b = make('button', $('filters'), name); b.type = 'button'; b.addEventListener('click', () => pick(state)); buttons.set(state, b); }
pick(null); if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
