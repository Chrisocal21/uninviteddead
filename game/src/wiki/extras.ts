/** What the wiki has besides the catalog and the guides, all of it out of the roadmap's list: what is being done today, how far every part of the game is, and the pictures. */
import { PARTS, SAYS, dayText, type Part, type State } from '../roadmap/rules';
import { $, BOXES, MARKS, days, draw, drawer, fold, list, make, road } from '../roadmap/shared';

/** The short plan, for today and tomorrow. */
export function todayInto(into: Element) {
  const box_ = make('div', into); box_.id = 'today';
  for (const p of days) { const box = make('div', box_, '', 'card'); make('h2', box, p.name); make('time', box, dayText(p.day)).dateTime = p.day; make('p', box, p.about); list(box, p.items, BOXES); }
}
const ORDER: State[] = ['now', 'built', 'next', 'later', 'parked', 'done'];
/** Every part of the game, and how much of it is there. */
export function partsInto(into: Element) {
  const box_ = make('div', into); box_.id = 'parts';
  for (const part of Object.keys(PARTS) as Part[]) {
    const all = road.stretches.filter((s) => s.part === part); if (!all.length) continue; const box = make('div', box_, '', part); make('h2', box, PARTS[part]);
    for (const s of all) {
      const { d, sum, body } = drawer(box, 'part'); d.id = `part-${s.id}`; d.className = s.state; sum.append(draw(MARKS[s.state])); make('h3', sum, s.name).title = SAYS[s.state];
      make('i', sum).style.setProperty('--k', `${s.percent}%`); make('b', sum, `${s.percent}%`); sum.append(fold());
      make('p', body, s.about); list(body, ORDER.flatMap((st) => s.items.filter((i) => i.state === st))); make('small', body, s.worked ? `Last worked on ${dayText(s.worked)}` : 'Not started');
    }
  }
  make('p', box_, 'The percentages are estimates.', 'note');
}

/** The pictures. One of them large, with the arrow keys or a swipe to go on. */
const at = (file: string, small = false) => `/assets/roadmap/${file}${small ? '-small' : ''}.webp`, big = $<HTMLDialogElement>('#big'), wrap = (i: number) => (i + road.pictures.length) % road.pictures.length;
let shown = 0;
const show = (i: number) => { shown = wrap(i); const p = road.pictures[shown], img = $<HTMLImageElement>('#big img'); img.src = at(p.file); img.alt = p.title; $('#big strong').textContent = p.title; $('#big span').textContent = p.text; if (!big.open) big.showModal(); for (const n of [1, -1]) new Image().src = at(road.pictures[wrap(shown + n)].file); };
$('#big .back').append(draw('M10 3L5 8l5 5')); $('#big .on').append(draw('M6 3l5 5-5 5')); $('#big .shut').append(draw('M4 4l8 8M12 4l-8 8'));
$('#big .back').addEventListener('click', () => show(shown - 1)); $('#big .on').addEventListener('click', () => show(shown + 1)); $('#big .shut').addEventListener('click', () => big.close());
big.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(shown - 1); if (e.key === 'ArrowRight') show(shown + 1); }); big.addEventListener('click', (e) => { if (e.target === big) big.close(); });
let from = 0; big.addEventListener('touchstart', (e) => { from = e.touches[0].clientX; }, { passive: true }); big.addEventListener('touchend', (e) => { const by = e.changedTouches[0].clientX - from; if (Math.abs(by) > 50) show(shown + (by < 0 ? 1 : -1)); }, { passive: true });
/** The wall they hang on. */
export function picturesInto(into: Element) {
  const box_ = make('div', into); box_.id = 'pictures'; const wall = make('ul', box_);
  road.pictures.forEach((p, i) => { const b = make('button', make('li', wall)); b.type = 'button'; const img = make('img', b); img.loading = 'lazy'; img.decoding = 'async'; img.width = 720; img.height = 405; img.alt = ''; img.src = at(p.file, true); make('span', b, p.title); b.addEventListener('click', () => show(i)); });
}
