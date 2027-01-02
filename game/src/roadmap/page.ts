/** The page at /roadmap: the calendar of what comes when, the three years and the twelve months, and nothing else. All the rest is in the wiki (`../wiki/page.ts`). Made like the pause menu of the game: the logo and how far it is on the left, tabs along the top, one panel. It reads `roadmap.json` and nothing else, and it does not load the game. */
import './page.css';
import { allOf, dayText, halfText, monthNow, monthText, ticked, wholeWay } from './rules';
import { $, BOXES, days, drawer, fold, list, make, road, today } from './shared';

/** The left side, as in the pause menu: the day, what is being done, and four bars. */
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

/** The tabs: a click, Q and E as in the game, or the arrow keys when one has the focus. The address keeps the open one, and `#cooking` opens that part. */
const tabs = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')]; let open = 0;
const turn = (i: number, focus = false) => { open = (i + tabs.length) % tabs.length; tabs.forEach((t, n) => { const on = n === open; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; $(`#${t.getAttribute('aria-controls')}`).hidden = !on; }); $('main').scrollTop = 0; const t = tabs[open]; t.scrollIntoView({ block: 'nearest', inline: 'center' }); if (focus) t.focus(); };
const go = (i: number, focus = false) => { turn(i, focus); history.replaceState(null, '', `#${tabs[open].getAttribute('aria-controls')}`); };
tabs.forEach((t, i) => t.addEventListener('click', () => go(i)));
window.addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; const by = e.code === 'KeyQ' ? -1 : e.code === 'KeyE' ? 1 : document.activeElement?.role === 'tab' ? (e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0) : 0; if (by) { e.preventDefault(); go(open + by, document.activeElement?.role === 'tab'); return; } const on = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (on && !$('#months').hidden) { e.preventDefault(); pick(picked + on); history.replaceState(null, '', `#${leaves[picked].leaf.id}`); if (strip.contains(document.activeElement)) leaves[picked].b.focus(); } });
const asked = () => { const to = document.getElementById(location.hash.slice(1)), i = tabs.findIndex((t) => t.getAttribute('aria-controls') === (to?.closest('section')?.id ?? 'road')); turn(Math.max(0, i)); const m = leaves.findIndex((q) => q.leaf === to); if (m >= 0) pick(m); if (to instanceof HTMLDetailsElement) { to.open = true; to.scrollIntoView({ block: 'nearest' }); } }; asked(); addEventListener('hashchange', asked);
/** What was on this page before and is in the wiki now: an old link still gets there. */
const old = location.hash.slice(1), part = road.stretches.some((s) => s.id === old); if (part || ['today', 'parts', 'pictures'].includes(old)) location.replace(`/wiki#${part ? `part-${old}` : old === 'pictures' ? old : 'next'}`);
