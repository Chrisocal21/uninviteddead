/** The page at /gamewiki/roadmap, made like the pause menu of the game: the logo and how far it is on the left, tabs along the top, one panel. Few words at first, and the rest when you open something. It reads `roadmap.json` and nothing else, and it does not load the game. */
import './page.css';
import { ours } from '../world/names';
import data from './roadmap.json';
import { PARTS, SAYS, allOf, coming, dayText, halfText, monthNow, monthText, newest, ticked, wholeWay, type Item, type Part, type Roadmap, type State } from './rules';

/** The newest list is on the branch `notes`, so a tick shows up without putting the whole game online again (docs/RULES.md). No answer within two seconds, and the one that came with the page will do. */
const NOTES = 'https://raw.githubusercontent.com/Chrisocal21/uninviteddead/notes/game/src/roadmap/roadmap.json';
const fresh = async (): Promise<unknown> => { try { const r = await fetch(NOTES, { signal: AbortSignal.timeout(2000) }); return r.ok ? await r.json() : null; } catch { return null; } };
const named = (r: Roadmap): Roadmap => JSON.parse(ours(JSON.stringify(r))) as Roadmap; // the list says the real places, and a player reads ours
const own = data as Roadmap, road = named(import.meta.env.PROD || location.search === '?notes' ? newest(own, await fresh()) : own), make = <K extends keyof HTMLElementTagNameMap>(tag: K, into?: Element | null, text = '', cls = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; into?.append(e); return e; };
const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!;
/** Small marks, drawn as lines: a tick, a cone, a signpost, a dot, a bar. */
const MARKS: Record<State, string> = { done: 'M3.5 8.5l3 3 6-7', built: 'M3.5 8.5l3 3 6-7', now: 'M8 2.5l4 10.5H4zM5.6 8.8h4.8M2.5 13.5h11', next: 'M8 14V2.5M8 3.5h4l1.5 1.5L12 6.5H8', later: 'M8 8h.01', parked: 'M5.5 3.5v9M10.5 3.5v9' };
/** The same as boxes to tick. */
const BOX = 'M4.5 2.5h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z', BOXES: Record<State, string> = { done: `${BOX}M5.2 8.3l2 2 3.7-4.4`, built: `${BOX}M5.2 8.3l2 2 3.7-4.4`, now: `${BOX}M5.6 8h4.8`, next: BOX, later: BOX, parked: BOX };
const NS = 'http://www.w3.org/2000/svg', draw = (d: string, cls = 'mark'): SVGSVGElement => { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', cls); p.setAttribute('d', d); s.append(p); return s; };
const fold = () => draw('M3.5 6l4.5 4.5L12.5 6', 'mark fold');
const list = (into: Element, items: Pick<Item, 'name' | 'state'>[], marks = MARKS) => { const ul = make('ul', into, '', 'list'); for (const i of items) { const li = make('li', ul, '', i.state); li.title = SAYS[i.state]; li.append(draw(marks[i.state])); make('span', li, i.name); } };
/** Something you can open. Of those with the same name only one is open at a time, so nothing gets long. */
const drawer = (into: Element, name: string) => { const d = make('details', into), sum = make('summary', d); d.name = name; return { d, sum, body: make('div', d, '', 'body') }; };

/** The left side, as in the pause menu: the day, what is being done, and four bars. */
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date()), days = coming(road.plan, today);
$('.when').textContent = dayText(road.updated); $('.aim b').textContent = days[0].items.find((i) => i.state === 'now')?.name ?? days[0].items.find((i) => i.state === 'next')?.name ?? days[0].name; $('.aim span').textContent = 'Being worked on right now';
const vital = (name: string, k: number) => { const d = make('div', $('#state dl')); d.style.setProperty('--k', `${k}%`); make('dt', d, name); make('dd', d, `${k}%`); };
/** The base game, and the three parts of it that need the most (Chris, Dec 31, 2026). */
vital('The base game', wholeWay(road)); for (const [id, name] of [['takeover', 'Your place'], ['tables', 'Crafting'], ['sound', 'Real sounds']]) { const s = road.stretches.find((q) => q.id === id); if (s) vital(name, s.percent); }

for (const y of road.years) {
  const box = make('div', $('#road'), '', 'card'), img = make('img', box); img.alt = ''; img.width = 720; img.height = 405; img.src = `/assets/roadmap/${y.picture}-small.webp`; make('b', box, String(y.year)); make('h2', box, y.name); make('p', box, y.goal); { const [n, of] = ticked(allOf(y)), d = make('div', box, '', 'far'); d.style.setProperty('--k', `${(100 * n) / of}%`); make('span', d, `${n} of ${of} ticked`); }
  if (y.months) { const ul = make('ul', box, '', 'rows'); y.months.forEach((m, i) => { const b = make('button', make('li', ul)); b.type = 'button'; make('b', b, monthText(m.month).slice(0, 3)); make('span', b, m.name); const [n, of] = ticked(m.blocks.flat()); make('small', b, `${n}/${of}`, n ? 'some' : ''); b.addEventListener('click', () => { go(tabs.findIndex((t) => t.id === 'tab-months')); pick(i); history.replaceState(null, '', `#${leaves[i].leaf.id}`); }); }); }
  for (const t of y.steps ?? []) { const { sum, body } = drawer(box, `year-${y.year}`); make('h3', sum, t.name); const [n, of] = ticked(t.items); make('small', sum, `${n}/${of}`, n ? 'some' : ''); sum.append(fold()); make('p', body, t.why); list(body, t.items, BOXES); }
}

/** The months: twelve along the top, and the one you pick below them, with a box for each half. */
const months = road.years.flatMap((y) => y.months ?? []), strip = make('div', $('#months'), '', 'strip'), now = monthNow(months, today); strip.role = 'group'; strip.ariaLabel = 'Months'; let picked = now;
const leaves = months.map((m, i) => {
  const [n, of] = ticked(m.blocks.flat()), name = monthText(m.month), b = make('button', strip, name.slice(0, 3), i === now ? 'here' : ''); b.type = 'button'; b.ariaLabel = `${name}: ${m.name}`; b.style.setProperty('--k', `${(100 * n) / of}%`); b.addEventListener('click', () => { pick(i); history.replaceState(null, '', `#${name.toLowerCase()}`); });
  const leaf = make('div', $('#months'), '', `month halves-${m.blocks.length}`); leaf.id = name.toLowerCase(); const card = make('div', leaf, '', 'card face'), img = make('img', card); img.alt = ''; img.width = 720; img.height = 405; img.loading = 'lazy'; img.src = `/assets/roadmap/${m.picture}-small.webp`; make('b', card, name); make('h2', card, m.name); make('p', card, m.goal); const d = make('div', card, '', 'far'); d.style.setProperty('--k', `${(100 * n) / of}%`); make('span', d, `${n} of ${of} ticked`);
  m.blocks.forEach((items, k) => { const box = make('div', leaf, '', 'card'), says = halfText(m.month, k, m.blocks.length); if (says) make('h3', box, says); list(box, items, BOXES); }); return { b, leaf };
});
const pick = (i: number) => { picked = Math.max(0, Math.min(months.length - 1, i)); leaves.forEach((q, k) => { q.leaf.hidden = k !== picked; q.b.setAttribute('aria-pressed', String(k === picked)); }); }; pick(now);

for (const p of days) { const box = make('div', $('#today'), '', 'card'); make('h2', box, p.name); make('time', box, dayText(p.day)).dateTime = p.day; make('p', box, p.about); list(box, p.items, BOXES); }

const ORDER: State[] = ['now', 'built', 'next', 'later', 'parked', 'done'];
for (const part of Object.keys(PARTS) as Part[]) {
  const all = road.stretches.filter((s) => s.part === part); if (!all.length) continue; const box = make('div', $('#parts'), '', part); make('h2', box, PARTS[part]);
  for (const s of all) {
    const { d, sum, body } = drawer(box, 'part'); d.id = s.id; d.className = s.state; sum.append(draw(MARKS[s.state])); make('h3', sum, s.name).title = SAYS[s.state];
    make('i', sum).style.setProperty('--k', `${s.percent}%`); make('b', sum, `${s.percent}%`); sum.append(fold());
    make('p', body, s.about); list(body, ORDER.flatMap((st) => s.items.filter((i) => i.state === st))); make('small', body, s.worked ? `Last worked on ${dayText(s.worked)}` : 'Not started');
  }
}
make('p', $('#parts'), 'The percentages are estimates.', 'note');

/** The pictures. One of them large, with the arrow keys or a swipe to go on. */
const at = (file: string, small = false) => `/assets/roadmap/${file}${small ? '-small' : ''}.webp`, big = $<HTMLDialogElement>('#big'), wall = make('ul', $('#pictures')), wrap = (i: number) => (i + road.pictures.length) % road.pictures.length;
let shown = 0;
const show = (i: number) => { shown = wrap(i); const p = road.pictures[shown], img = $<HTMLImageElement>('#big img'); img.src = at(p.file); img.alt = p.title; $('#big strong').textContent = p.title; $('#big span').textContent = p.text; if (!big.open) big.showModal(); for (const n of [1, -1]) new Image().src = at(road.pictures[wrap(shown + n)].file); };
road.pictures.forEach((p, i) => { const b = make('button', make('li', wall)); b.type = 'button'; const img = make('img', b); img.loading = 'lazy'; img.decoding = 'async'; img.width = 720; img.height = 405; img.alt = ''; img.src = at(p.file, true); make('span', b, p.title); b.addEventListener('click', () => show(i)); });
$('#big .back').append(draw('M10 3L5 8l5 5')); $('#big .on').append(draw('M6 3l5 5-5 5')); $('#big .shut').append(draw('M4 4l8 8M12 4l-8 8'));
$('#big .back').addEventListener('click', () => show(shown - 1)); $('#big .on').addEventListener('click', () => show(shown + 1)); $('#big .shut').addEventListener('click', () => big.close());
big.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(shown - 1); if (e.key === 'ArrowRight') show(shown + 1); }); big.addEventListener('click', (e) => { if (e.target === big) big.close(); });
let from = 0; big.addEventListener('touchstart', (e) => { from = e.touches[0].clientX; }, { passive: true }); big.addEventListener('touchend', (e) => { const by = e.changedTouches[0].clientX - from; if (Math.abs(by) > 50) show(shown + (by < 0 ? 1 : -1)); }, { passive: true });

/** The tabs: a click, Q and E as in the game, or the arrow keys when one has the focus. The address keeps the open one, and `#cooking` opens that part. */
const tabs = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')]; let open = 0;
const turn = (i: number, focus = false) => { open = (i + tabs.length) % tabs.length; tabs.forEach((t, n) => { const on = n === open; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; $(`#${t.getAttribute('aria-controls')}`).hidden = !on; }); $('main').scrollTop = 0; const t = tabs[open]; t.scrollIntoView({ block: 'nearest', inline: 'center' }); if (focus) t.focus(); };
const go = (i: number, focus = false) => { turn(i, focus); history.replaceState(null, '', `#${tabs[open].getAttribute('aria-controls')}`); };
tabs.forEach((t, i) => t.addEventListener('click', () => go(i)));
window.addEventListener('keydown', (e) => { if (big.open || e.ctrlKey || e.metaKey || e.altKey) return; const by = e.code === 'KeyQ' ? -1 : e.code === 'KeyE' ? 1 : document.activeElement?.role === 'tab' ? (e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0) : 0; if (by) { e.preventDefault(); go(open + by, document.activeElement?.role === 'tab'); return; } const on = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (on && !$('#months').hidden) { e.preventDefault(); pick(picked + on); history.replaceState(null, '', `#${leaves[picked].leaf.id}`); if (strip.contains(document.activeElement)) leaves[picked].b.focus(); } });
const asked = () => { const to = document.getElementById(location.hash.slice(1)), i = tabs.findIndex((t) => t.getAttribute('aria-controls') === (to?.closest('section')?.id ?? 'road')); turn(Math.max(0, i)); const m = leaves.findIndex((q) => q.leaf === to); if (m >= 0) pick(m); if (to instanceof HTMLDetailsElement) { to.open = true; to.scrollIntoView({ block: 'nearest' }); } }; asked(); addEventListener('hashchange', asked);
