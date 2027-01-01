/** Draws the HUD, in the look Chris approved (`docs/art-reference/hud/ud_hud_v1.png`). What it says is worked out in `rules.ts`. */
import { clockText } from '../life/needs';
import { STATE } from '../world/names';
import { TOWNS } from '../world/places';
import { clockLeft } from '../life/raid';
import { MARKS, along, bearing, dayText, type Slot, type Task, type Tips, marker } from './rules';
import type { Minimap } from './minimap';
import type { Thumbs } from './thumbs';

const icon = (d: string, more = '') => `<svg viewBox="0 0 24 24" aria-hidden="true"${more}>${d}</svg>`, LINE = ' class="line"';
const ICONS = {
  health: icon('<path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z"/>'),
  energy: icon('<circle cx="16" cy="3.6" r="2.4"/><path d="M6 8.5 10.5 6l4 2.2-2.6 5 3.6 3V22M11.6 13.6 9.4 17.4 4 18.4M14.4 8.6l2.4 3 3.8-.4"/>', LINE),
  food: icon('<path d="M4 2v6.5a3 3 0 0 0 6 0V2H8.7v6H7.7V2H6.3v6H5.3V2zM6 11h2v11H6zM15 2c3 1 4.5 4.5 4.5 8 0 2-1 3.5-2.5 4v8h-2z"/>'),
  water: icon('<path d="M12 2c4 5.5 6.5 8.7 6.5 12.5a6.5 6.5 0 0 1-13 0C5.5 10.7 8 7.5 12 2z"/>'),
  skull: icon('<path fill-rule="evenodd" d="M12 2c5 0 8.5 3.4 8.5 8 0 2.9-1.200 4.700-3 6v3.200c0 .9-.6 1.500-1.400 1.500h-.9V18.300h-1.300v3.200h-1.200v-3.200h-1.400v3.200h-1.200v-3.200H8.800v2.400h-.9c-.8 0-1.400-.6-1.400-1.500V16c-1.800-1.300-3-3.100-3-6 0-4.600 3.500-8 8.500-8zM8.400 9a2.200 2.200 0 1 0 0 4.400A2.200 2.200 0 0 0 8.400 9zm7.200 0a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400zM12 13.300l-1.200 2.500h2.400z"/>'),
  home: icon('<path d="M3 11.5 12 3l9 8.5M5.5 10v11h13V10M10 21v-6h4v6"/>', LINE),
  rounds: icon('<path d="M4 9c0-3 1-5.5 2-7 1 1.5 2 4 2 7v9H4zM4 19.5h4V22H4zM10 9c0-3 1-5.5 2-7 1 1.5 2 4 2 7v9h-4zM10 19.5h4V22h-4zM16 9c0-3 1-5.5 2-7 1 1.5 2 4 2 7v9h-4zM16 19.5h4V22h-4z"/>'),
};
const PAGE = `
<div class="task" role="status">${ICONS.home}<b></b><span></span></div>
<div class="compass"><div class="strip">${MARKS.map((m) => `<i style="left:${along(m.at) * 100}%"${m.name ? ` class="${m.name.length > 1 ? 'half' : 'main'}"` : ''}>${m.name}</i>`).join('')}</div></div>
<div class="when"><b></b><span></span></div>
<div class="until" role="timer" aria-label="Until the horde comes">${ICONS.skull}<b></b></div>
<div class="vitals"><div class="tips" hidden><p><b></b><span></span></p><ul aria-label="Controls"></ul></div>
  <p class="bar health" role="meter" aria-label="Health" aria-valuemin="0" aria-valuemax="100">${ICONS.health}<i><b></b></i></p><p class="bar energy" role="meter" aria-label="Energy" aria-valuemin="0" aria-valuemax="100">${ICONS.energy}<i><b></b><s></s></i></p>
  <p class="small"><span class="food" aria-label="Food">${ICONS.food}<b></b></span><span class="water" aria-label="Water">${ICONS.water}<b></b></span><span class="good"></span></p>
</div>
<div class="slots">${[1, 2, 3, 4, 5].map(() => '<div><kbd></kbd><i></i><b></b></div>').join('')}</div>
<div class="side"><p class="rounds">${ICONS.rounds}<b></b><span></span></p><p class="town">${TOWNS.concrete.name}, ${STATE}</p></div>
<div class="map"><canvas></canvas><svg class="you" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 19.5 21 12 16.8 4.5 21z"/></svg><i>N</i><i>E</i><i>S</i><i>W</i><b class="friend"></b><b class="friend abode"></b><b class="friend sack"></b></div>`;

/** Before the map is made, so there is somewhere to draw it. */
export const hudPage = (root: HTMLElement) => { root.innerHTML = PAGE; };

export type Shown = { yaw: number; x: number; y: number; z: number; health: number; /** A bad wound, that does not get better by itself. */ wound: boolean; energy: number; /** How much of its bar is red: energy does not go that high until you rest. */ tired: number; winded: boolean; food: number; water: number; /** What a good meal or a good night still does for you, in words. */ good: string; day: number; hour: number; /** Hours until the horde comes, 0 while it is here. */ horde: number; /** The last bag you dropped. */ bag: { x: number; y: number; z: number } | null; /** The nearest house of yours, unless you are in it. */ house: { x: number; y: number; z: number } | null; slots: () => Slot[]; keys: string[]; task: () => Task | null; /** The driving controls while they are worth showing, or the companion's menu. */ tips: Tips | null; /** Loaded and carried, or what to say instead. */ rounds: [number, number] | string; /** Your companion, if you have one. */ friend: { x: number; y: number; z: number; hurt: boolean } | null };
/** How often the parts that do not move with you are looked at (s), and under how much a reading is low. */
const EVERY = 0.1, LOW = 25, REST = 6;
/** Hours before the horde that the countdown starts to press. */
const SOON = 6;

export function createHud(root: HTMLElement, map: Minimap, thumbs: Thumbs) {
  const $ = <T extends HTMLElement = HTMLElement>(q: string) => root.querySelector<T>(q)!, all = (q: string) => [...root.querySelectorAll<HTMLElement>(q)];
  const text = (e: HTMLElement, t: string) => { if (e.textContent !== t) e.textContent = t; }, style = (e: HTMLElement | SVGElement, k: 'transform' | 'background', v: string) => { if (e.dataset[k] !== v) { e.dataset[k] = v; e.style[k] = v; } };
  const strip = $('.strip'), you = root.querySelector<SVGElement>('.you')!, slots = all('.slots > div').map((e) => ({ e, key: e.children[0] as HTMLElement, pic: e.children[1] as HTMLElement, n: e.children[2] as HTMLElement }));
  const bars = (['health', 'energy'] as const).map((k) => ({ k, e: $(`.${k}`), b: $(`.${k} b`) })), red = $('.energy s'), good = $('.small .good'), small = (['food', 'water'] as const).map((k) => ({ k, e: $(`.small .${k}`), b: $(`.small .${k} b`) }));
  const goal = $('.task'), [goalName, goalMore] = [$('.task b'), $('.task span')], [day, hour] = [$('.when b'), $('.when span')], until = $('.until'), untilLeft = $('.until b'), rounds = $('.rounds'), [loaded, spare] = [$('.rounds b'), $('.rounds span')];
  const mate = $('.map .friend'), sack = $('.map .sack'), abode = $('.map .abode'), tray = $('.slots'), tips = $('.tips'), [tipHead, tipTitle, tipMore, tipList] = [$('.tips p'), $('.tips b'), $('.tips span'), $('.tips ul')]; let wait = 0, tipped = '', held = '', quiet = 0;
  return {
    show(on: boolean) { if (root.hidden === on) root.hidden = !on; },
    update(dt: number, s: Shown) {
      const deg = bearing(s.yaw);
      style(strip, 'transform', `translateX(${(-along(deg) * 100).toFixed(3)}%)`);
      style(you, 'transform', `rotate(${deg.toFixed(1)}deg)`);
      map.at(s.x, s.y, s.z);
      if (mate.hidden === !!s.friend) mate.hidden = !s.friend;
      if (s.friend) { const p = marker(s, s.friend); style(mate, 'transform', `translate(calc(var(--map) * ${p.u.toFixed(3)}), calc(var(--map) * ${p.v.toFixed(3)}))`); mate.classList.toggle('far', p.edge); mate.classList.toggle('low', s.friend.hurt); }
      if (abode.hidden === !!s.house) abode.hidden = !s.house;
      if (s.house) { const p = marker(s, s.house); style(abode, 'transform', `translate(calc(var(--map) * ${p.u.toFixed(3)}), calc(var(--map) * ${p.v.toFixed(3)}))`); abode.classList.toggle('far', p.edge); }
      if (sack.hidden === !!s.bag) sack.hidden = !s.bag;
      if (s.bag) { const p = marker(s, s.bag); style(sack, 'transform', `translate(calc(var(--map) * ${p.u.toFixed(3)}), calc(var(--map) * ${p.v.toFixed(3)}))`); sack.classList.toggle('far', p.edge); }
      if ((wait -= dt) > 0) return;
      wait = EVERY;
      for (const { k, e, b } of bars) { const v = Math.max(0, Math.min(100, Math.round(s[k]))); style(b, 'transform', `scaleX(${v / 100})`); if (e.getAttribute('aria-valuenow') !== String(v)) e.setAttribute('aria-valuenow', String(v)); e.classList.toggle('low', k === 'health' ? v < LOW || s.wound : s.winded); }
      style(red, 'transform', `scaleX(${Math.round(s.tired) / 100})`);
      for (const { k, e, b } of small) { const v = Math.round(s[k]); text(b, `${v}%`); e.classList.toggle('low', v < LOW); } text(good, s.good);
      text(day, dayText(s.day)); text(hour, clockText(s.hour));
      text(untilLeft, s.horde > 0 ? clockLeft(s.horde) : 'Now'); until.classList.toggle('soon', s.horde < SOON);
      const t = s.task(); goal.classList.toggle('none', !t); if (t) { text(goalName, t.title); text(goalMore, t.more); }
      if (tips.hidden === !!s.tips) tips.hidden = !s.tips;
      if (s.tips) { const { title = '', more = '', list } = s.tips, now = JSON.stringify(s.tips); if (now !== tipped) { tipped = now; tipHead.hidden = !title; text(tipTitle, title); text(tipMore, more); tipList.replaceChildren(...list.map((d) => { const li = document.createElement('li'), k = document.createElement('kbd'); k.textContent = d.key; if (d.on !== undefined) li.className = `row${d.on ? ' on' : ''}${d.now ? ' now' : ''}${d.key ? '' : ' bare'}`; li.append(...(d.key ? [k] : []), d.does); return li; })); } }
      const gun = typeof s.rounds !== 'string'; rounds.classList.toggle('word', !gun); text(loaded, gun ? String(s.rounds[0]) : (s.rounds as string)); text(spare, gun ? String(s.rounds[1]) : '');
      const now = s.slots(), key_ = now.map((k) => `${k.what}${k.n}${k.on}`).join(); // it steps back when nothing in it has changed for a while
      quiet = key_ === held ? quiet + EVERY : 0; held = key_; tray.classList.toggle('rest', quiet > REST);
      now.forEach((slot, i) => {
        const { e, key, pic, n } = slots[i]; text(key, s.keys[i]); text(n, slot.n && slot.n > 1 ? String(slot.n) : '');
        const css = slot.what && thumbs.css(slot.what); style(pic, 'background', css ?? 'none'); e.classList.toggle('on', slot.on); if (e.title !== slot.name) e.title = slot.name;
      });
    },
  };
}
