/** What is on the pause menu's own tabs: the map, your pack, your companion, and the test tools. Each is drawn afresh when its tab opens. */
import { lasts } from '../loot/spoil';
import { CHAPTERS, GOALS, MORE, MOST, TO_DO, type GoalId } from '../life/goals';
import { TOWNS } from '../world/places';
import { LEVELS, LEVEL_IDS, type LevelId } from '../life/level';
import { codeOf } from '../net/address';
import { counted } from '../loot/drop';
import { ITEMS, ITEM_IDS, called, hung, placesIn, pocketed, type ItemId, type Stack } from '../loot/loot';
import { clockText } from '../life/needs';
import { HEROES, WHO, type Who } from '../friend/duo';
import { SORTS, SORT_IDS, type Sort } from '../loot/sort';
import type { Thumbs } from '../hud/thumbs';
import { openAt } from './fog';
import type { MapModel } from './model';
import { ALL, AREAS, glide, kept, over, slid, type View } from './region';
import { about } from './rules';

export const make = <K extends keyof HTMLElementTagNameMap>(tag: K, into: HTMLElement, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; into.append(e); return e; };
export const press = (into: HTMLElement, text: string, act: () => void) => { const b = make('button', into, text); b.type = 'button'; b.addEventListener('click', act); return b; };
/** Draws it again without losing which button you were on. */
export const again = (root: HTMLElement, fill: () => void) => { const at = [...root.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement); root.replaceChildren(); fill(); if (at >= 0) root.querySelectorAll('button')[at]?.focus({ preventScroll: true }); };

/** `far`: a place name, written without a dot. */
export type Mark = { x: number; y: number; z: number; what: 'bag' | 'friend' | 'truck' | 'bed' | 'home' | 'place'; name: string };
export type MapNow = { you: { x: number; y: number; z: number; yaw: number }; marks: Mark[]; /** What is open and what is still dark (`fog.ts`). */ open: Uint8Array; /** What zooms on a controller, if that is in your hands. */ pad: string };
const COLORS: Record<Mark['what'], string> = { bag: '#e8c64a', friend: '#f1ede4', truck: '#7fb0cf', bed: '#d3b66a', home: '#e08a5c', place: '#f1ede4' };
/** The whole territory in 3D, with what is on it written over the top. `model` is made the first time it opens. `ends`: where a road leaves the land you can walk. */
export function createMapPage(root: HTMLElement, makeModel: () => Promise<MapModel>, ends_: [number, number][], look: () => MapNow, spot: { name: string; x: number; z: number } = { name: TOWNS.concrete.name, x: 0, z: 0 }) {
  // what the game calls the middle is somewhere else on the big map
  const ends = ends_.map(([x, z]): [number, number] => [x + spot.x, z + spot.z]), look_ = (): MapNow => { const n = look(); return { you: { ...n.you, x: n.you.x + spot.x, z: n.you.z + spot.z }, pad: n.pad, open: n.open, marks: n.marks.map((m) => ({ ...m, x: m.x + spot.x, z: m.z + spot.z })) }; };
  const box = make('div', root, '', 'chart'), canvas = make('canvas', box), key = make('aside', root), g = canvas.getContext('2d')!, still = matchMedia('(prefers-reduced-motion: reduce)');
  let covered: Uint8Array | null = null, model: MapModel | null = null, asked = false, now: MapNow | null = null, w = 0, h = 0, dpr = 1, area = -1, at: View = { x: 0, z: 0, far: 2300, yaw: 0, pitch: 0.7 }, to = at, taken: [number, number, number, number][] = [], lying: typeof taken = [], em = 16;
  const place = (x: number, z: number, up = 0) => { const p = model!.spot(x, z, up); return p && { x: p.x * w, y: p.y * h }; };
  /** Words with a dark edge, unless something more important is written there already. */
  const word = (t: string, x: number, y: number, font: string, side: 'center' | 'left' = 'center') => {
    g.font = font; const wide = g.measureText(t).width, l = side === 'left' ? x : x - wide / 2, b: [number, number, number, number] = [l - 4, y - em * 0.65, l + wide + 4, y + em * 0.65];
    if (taken.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) return; taken.push(b);
    g.textAlign = 'left'; g.lineWidth = 3.5; g.strokeStyle = '#0a0e11d9'; g.strokeText(t, l, y); g.fillStyle = '#f1ede4'; g.fillText(t, l, y);
  };
  const line = (points: ({ x: number; y: number } | null)[], shut = true) => { g.beginPath(); let pen = false; for (const p of points) { if (!p) { pen = false; continue; } if (pen) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); pen = true; } if (shut && points.every(Boolean)) g.closePath(); };
  /** Where the menu and the list lie over the map: nothing is written under them. */
  const panels = () => { const b = box.getBoundingClientRect(); return [...document.querySelectorAll<HTMLElement>('#menu, #map aside')].map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r): [number, number, number, number] => [r.left - b.left - em, r.top - b.top - em, r.right - b.left + em * 0.5, r.bottom - b.top + em]); };
  /** A striped board on two legs: the road is closed here. */
  const closed = (x: number, z: number, size: number) => {
    const p = place(x, z); if (!p || lying.some(([a, b, c, d]) => p.x > a && p.x < c && p.y > b && p.y < d)) return; const a = size, b = size * 0.42; g.save(); g.translate(p.x, p.y - size * 0.62);
    g.fillStyle = '#d8d2c4'; g.strokeStyle = '#0a0e11'; g.lineWidth = 2; for (const s of [-1, 1]) { g.fillRect(s * a * 0.62 - 1.5, 0, 3, size * 0.6); }
    g.beginPath(); g.rect(-a, -b, a * 2, b * 2); g.fill(); g.stroke(); g.clip(); g.fillStyle = '#c8502e'; for (let i = -3; i < 4; i++) { const l = i * a * 0.62; g.beginPath(); g.moveTo(l, b); g.lineTo(l + a * 0.31, b); g.lineTo(l + a * 0.31 + b * 1.4, -b); g.lineTo(l + b * 1.4, -b); g.fill(); }
    g.restore(); taken.push([p.x - a, p.y - size * 1.1, p.x + a, p.y]);
  };
  const SERIF = '"IM Fell Double Pica", Georgia, serif', SANS = '"Roboto Condensed", "Arial Narrow", Arial, sans-serif';
  const over_ = () => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); if (!now || !model) return; g.textBaseline = 'middle'; g.lineJoin = 'round'; lying = panels(); taken = [...lying]; const { you, open } = now, close = at.far < 9000, shut = ends.filter(([x, z]) => openAt(open, x, z) > 0.4);
    // the land you can walk
    for (const o of Object.values(TOWNS)) { const HALF = o.size / 2, edge: [number, number][] = []; for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) for (let i = 0; i < 12; i++) edge.push([o.x + (a + ((c - a) * i) / 12) * HALF, o.z + (b + ((d - b) * i) / 12) * HALF]);
    line(edge.map(([x, z]) => place(x, z))); g.lineWidth = 2.5; g.strokeStyle = close ? '#f1ede480' : '#fff'; g.stroke(); }
    if (!close) {
      AREAS.forEach((a, i) => { const on = i === area; line(Array.from({ length: 56 }, (_, k) => place(a.x + Math.cos(k / 56 * Math.PI * 2) * a.r, a.z + Math.sin(k / 56 * Math.PI * 2) * a.r))); g.fillStyle = on ? '#e08a5c14' : '#0d141626'; g.fill(); g.setLineDash(on ? [] : [em * 0.5, em * 0.4]); g.lineWidth = on ? 3 : 1.75; g.strokeStyle = on ? '#f0a071' : a.later ? '#ece0c280' : '#ece0c2d0'; g.stroke(); g.setLineDash([]); });
    }
    // you
    const p = place(you.x, you.z), q = place(you.x - Math.sin(you.yaw) * at.far * 0.02, you.z - Math.cos(you.yaw) * at.far * 0.02), r = em * (close ? 1.15 : 0.85);
    if (p) taken.push([p.x - r, p.y - r, p.x + r, p.y + r]);
    if (close) {
      for (const [x, z] of shut) closed(x, z, em * 0.8);
      for (const m of now.marks) {
        const p = place(m.x, m.z, m.what === 'place' ? 14 : 1); if (!p) continue; if (m.what === 'place') { word(m.name, p.x, p.y - em, `400 ${em * 1.15}px ${SERIF}`); continue; }
        g.beginPath(); g.arc(p.x, p.y, em * 0.42, 0, 7); g.fillStyle = COLORS[m.what]; g.fill(); g.lineWidth = 2; g.strokeStyle = '#0a0e11'; g.stroke(); word(m.name, p.x + em * (m.what === 'home' ? 1.1 : 0.75), p.y, `500 ${em * 0.95}px ${SANS}`, 'left');
      }
      for (const [x, z] of shut) { const p = place(x, z); if (p) word('Road closed', p.x, p.y + em * 0.8, `500 ${em * 0.85}px ${SANS}`); }
    } else {
      if (p) word(spot.name, p.x, p.y - em * 1.5, `600 ${em * 1.1}px ${SANS}`); const home = place(0, 0); if (home && spot.name !== TOWNS.concrete.name) word(TOWNS.concrete.name, home.x, home.y, `400 ${em * 1.2}px ${SERIF}`);
      for (const i of [area, ...AREAS.keys()]) { const a = AREAS[i]; if (!a || !i || a.name === spot.name) continue; const p = place(a.x, a.z); if (p) word(a.name, p.x, p.y, `400 ${em * (a.later ? 1 : 1.2)}px ${SERIF}`); }
      AREAS.forEach((a) => { if (a.gate) closed(...a.gate, em * (at.far > 90000 ? 0.42 : 0.6)); });
    }
    if (p && q) { g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(q.x - p.x, p.y - q.y)); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.72, r * 0.8); g.lineTo(0, r * 0.4); g.lineTo(-r * 0.72, r * 0.8); g.closePath(); g.lineWidth = 3; g.strokeStyle = '#0a0e11'; g.stroke(); g.fillStyle = '#ffd37a'; g.fill(); g.restore(); }
  };
  const go = (v: View) => { to = kept({ ...v, yaw: Math.atan2(Math.sin(v.yaw), Math.cos(v.yaw)) }); }, me = () => { if (now) { area = -1; go({ ...to, x: now.you.x, z: now.you.z }); side_(); } };
  const pick = (i: number) => { area = area === i ? -1 : i; go(area < 0 ? ALL : over(AREAS[i])); side_(); };
  /** `x`, `y`: the spot that stays put, from the middle (px). */
  const zoom = (by: number, x = 0, y = 0) => { const was = to; go({ ...to, far: to.far / by }); const k = 1 - to.far / was.far; if (x || y) go({ ...slid(was, (x / h) * k, (y / h) * k), far: to.far }); };
  const pan = (x: number, y: number) => go(slid(to, x / h, y / h)), turn = (x: number, y: number) => go({ ...to, yaw: to.yaw - x, pitch: to.pitch + y });
  new ResizeObserver(() => { w = box.clientWidth; h = box.clientHeight; dpr = Math.min(2, devicePixelRatio); if (!w || !h) return; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); em = parseFloat(getComputedStyle(box).fontSize); }).observe(box);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY > 0 ? 1 / 1.3 : 1.3, e.offsetX - w / 2, e.offsetY - h / 2); }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => canvas.setPointerCapture(e.pointerId));
  canvas.addEventListener('pointermove', (e) => { if (e.buttons & 2 || (e.buttons & 1 && e.shiftKey)) turn(e.movementX * 0.005, e.movementY * 0.004); else if (e.buttons & 1) { pan(-e.movementX, -e.movementY); at = { ...to, far: at.far, yaw: at.yaw, pitch: at.pitch }; } });
  window.addEventListener('keydown', (e: KeyboardEvent) => { if (e.code === 'KeyC' && !e.repeat && canvas.getClientRects().length && model) { e.preventDefault(); me(); } });
  const side_ = () => again(key, () => {
    make('p', key, area < 0 ? 'The territory' : AREAS[area].name, 'where'); make('p', key, area < 0 ? `${TOWNS.concrete.name} and ${TOWNS.rockport.name} are open. The roads to everywhere else are closed for now.` : `${AREAS[area].what} ${AREAS[area].open ?? (area ? 'Road closed.' : '')}`, 'more');
    press(key, 'See all of it', () => { area = -1; go(ALL); side_(); }).className = 'wide'; press(key, 'Back to you (C)', me);
    const row = make('div', key, '', 'pair'); press(row, 'In', () => zoom(1.6)); press(row, 'Out', () => zoom(1 / 1.6)); press(row, 'Turn left', () => turn(-0.4, 0)); press(row, 'Turn right', () => turn(0.4, 0));
    make('p', key, now?.pad ? `Right stick to move, press it to go back to you, ${now.pad} to zoom` : 'Drag to move, C goes back to you, right-drag to turn and tilt, wheel to zoom', 'how'); make('p', key, 'Dark: you have not been there yet.', 'how');
    for (const later of [false, true]) { make('h4', key, later ? 'Further off' : 'Along the valley'); AREAS.forEach((a, i) => { if (!!a.later !== later) return; const b = press(key, a.name, () => pick(i)); b.className = i === area ? 'area on' : 'area'; b.setAttribute('aria-pressed', String(i === area)); }); }
    const list = make('ul', key); make('li', list, 'You', 'you'); make('li', list, 'Road closed', 'shut'); for (const m of now!.marks) if (m.what !== 'place') { const li = make('li', list, m.name); li.style.setProperty('--dot', COLORS[m.what]); }
  });
  /** Makes the model, once. If it cannot be fetched, the next time the map opens tries again. */
  const fetch_ = async () => { if (asked) return; asked = true; box.classList.add('wait'); try { const made = await makeModel(); await made.warm({ ...at, far: ALL.far }); for (const far of [ALL.far, 2300]) made.render({ ...at, far }, null, 160, 90); model = made; box.classList.remove('wait'); } catch (e) { asked = false; console.error(e); } };
  return {
    zoom, pan, /** Once the game is up, a little at a time, so it is there when you open it. */ ready: fetch_,
    /** It opens with you in the middle, as near as you left it. */
    show() { now = look_(); area = -1; at = to = kept({ ...to, x: now.you.x, z: now.you.z }); side_(); void fetch_(); }, home: me,
    /** Draws it in place of the game while its tab is open. False: it is not open. */
    draw(dt: number) { if (!model || !now || !w || !h || !canvas.getClientRects().length) return false; at = still.matches ? to : glide(at, to, 1 - Math.exp(-dt * 7)); if (covered !== now.open) model.cover((covered = now.open)); model.render(at, area > 0 ? AREAS[area] : null, w, h); over_(); return true; },
  };
}

/** The little number on each of them. */
const counts = new WeakMap<Stack, HTMLElement>();
/** What is in a pack: a place each, and under that the weapon parts, which take none. `press`: what clicking one does. */
function cells(into: HTMLElement, thumbs: Thumbs, stacks: Stack[], places: number, tell: (s: Stack | null) => void, press: (i: number) => void, /** The other mouse button. */ other?: (i: number) => void) {
  const all = stacks.map((s, i) => ({ s, i })), things = all.filter(({ s }) => !pocketed(s.id) && !hung(s.id)), game = all.filter(({ s }) => hung(s.id)), parts = all.filter(({ s }) => pocketed(s.id)), grid = make('div', into, '', 'bag');
  const cell = (grid: HTMLElement, { s, i }: { s: Stack; i: number }) => {
    const b = make('button', grid, '', 'cell'), pic = make('i', b), css = thumbs.css(s.id, s.mix); b.type = 'button'; if (css) pic.style.background = css; else pic.className = 'none';
    make('span', b, called(s)); if (s.n > 1) counts.set(s, make('b', b, String(s.n)));
    b.addEventListener('focus', () => tell(s)); b.addEventListener('pointerenter', () => tell(s)); b.addEventListener('pointerleave', () => tell(null)); b.addEventListener('blur', () => tell(null));
    b.addEventListener('click', () => press(i)); if (other) b.addEventListener('contextmenu', (e) => { e.preventDefault(); other(i); });
  };
  for (let k = 0; k < Math.max(places, things.length); k++) if (things[k]) cell(grid, things[k]); else make('div', grid, '', 'cell empty');
  if (game.length) { make('h3', into, 'Hanging off the side of your pack'); const row = make('div', into, '', 'bag'); for (const p of game) cell(row, p); }
  if (parts.length) { make('h3', into, 'Weapon parts, they take no places'); const row = make('div', into, '', 'bag'); for (const p of parts) cell(row, p); }
}

export type GearNow = { stacks: Stack[]; places: number; /** The hour of the game, for what goes bad. */ hour: number; /** What is in your hands and the guns. */ held: [string, string][]; note: string; /** What the keys are called now. */ keys: { eat: string; medicine: string }; /** You picked one: it is used, or held. Why not, or ''. */ use(s: Stack): string; /** Puts your pack in order. */ sort(how: Sort): void; /** So many of these lie on the ground now. What came of it. */ drop(s: Stack, n: number): string; /** Why nothing can be dropped here, or null. */ noDrop(): string | null };
/** The row of ways to put a pack in order. */
const sorts = (into: HTMLElement, name: string, sort: (how: Sort) => void, show: (said: string) => void) => { const s = make('div', into, '', 'sorts'); s.setAttribute('role', 'group'); s.setAttribute('aria-label', `Sort: ${name}`); make('span', s, 'Sort by'); for (const how of SORT_IDS) press(s, SORTS[how], () => { sort(how); show(`Sorted by ${SORTS[how].toLowerCase()}`); }); };
export function createGearPage(root: HTMLElement, thumbs: Thumbs, look: () => GearNow) {
  /** What you point at, the line of text, what was just said there, and since when you hold the key to drop it. */
  let at: Stack | null = null, says: HTMLElement | null = null, until = 0, letting: { s: Stack; from: number } | null = null, tick = 0;
  const show = (said = '') => again(root, () => {
    const { stacks, places, hour, held, note, keys, use, sort, drop, noDrop } = look(); until = said ? performance.now() + 1600 : 0;
    const bar = make('dl', root, '', 'facts'); for (const [k, v] of held) { const d = make('div', bar); make('dt', d, k); make('dd', d, v); }
    make('h3', root, `Pack, ${placesIn(stacks)} of ${places} places used`); if (stacks.length > 1) sorts(root, 'Pack', sort, show);
    const bags = make('div', root), more = make('p', root, '', 'more'), tell = (s: Stack | null) => { if (letting) return; at = s; more.textContent = s && performance.now() > until ? `${about(s, keys)}${s.by === undefined ? '' : ` Good for another ${lasts(Math.max(1, s.by - hour))}.`}${ITEMS[s.id].kind === 'melee' || 'heals' in ITEMS[s.id] || 'feeds' in ITEMS[s.id] || 'wets' in ITEMS[s.id] ? ' Pick it to use this one now.' : ''}` : said || note; };
    cells(bags, thumbs, stacks, places, tell, (i) => { const no = use(stacks[i]); if (no) more.textContent = no; }, (i) => show(noDrop() ?? drop(stacks[i], 1))); says = more; tell(null);
    more.setAttribute('role', 'status');
  });
  const many = (now = performance.now()) => (letting ? counted((now - letting.from) / 1000, letting.s.n) : 0);
  const line = () => { if (!letting || !says) return; const { s } = letting, n = many(), name = called(s).toLowerCase(); says.textContent = s.n > 1 ? `Drop ${n} of ${s.n}: ${name}${n < s.n ? '. Hold for more' : ''}` : `Drop: ${name}`; const count = counts.get(s); if (count) count.textContent = `${n} of ${s.n}`; tick = requestAnimationFrame(line); };
  return {
    show: () => { letting = null; at = null; cancelAnimationFrame(tick); show(); },
    /** The key to drop something goes down, and comes up again: then so many of what you point at lie on the ground. `when`: the time the key itself says, so a picture that takes long never turns a tap into a long hold. */
    letGo(down: boolean, when = performance.now()) {
      if (down) { if (letting || !at || !says) return; const { stacks, noDrop } = look(), no = noDrop(); if (!stacks.includes(at)) return; if (no) { says.textContent = no; return; } letting = { s: at, from: when }; line(); return; }
      if (!letting) return; const { s } = letting, n = many(when); letting = null; cancelAnimationFrame(tick); show(look().drop(s, n));
    },
  };
}

/** Something you can make by hand. `pic`: the CSS of its picture. */
export type Craftable = { id: string; label: string; group: string; about: string; pic: string | null; needs: { name: string; pic: string | null; need: number; have: number; /** You keep it. */ tool?: boolean }[]; ready: boolean; /** On the button, when something else than the makings is missing. */ why?: string; /** On the button, when it is not making. */ does?: string; /** On the button while parts are missing: you can begin with what you have. */ starts?: string; act(): string };
/** The crafting page: everything you know how to make on the left, and on the right what goes into the one you look at. */
export function createCraftPage(root: HTMLElement, look: () => Craftable[], title = 'Made by hand') {
  let at = '', said = '';
  const picture = (into: HTMLElement, css: string | null, cls: string) => { const i = make('i', into, '', cls); if (css) i.style.background = css; };
  const show = () => again(root, () => {
    const all = look(), now = all.find((c) => c.id === at) ?? all.find((c) => c.ready) ?? all[0]; at = now.id;
    const page = make('div', root, '', 'handbook'), left = make('div', page, '', 'known'), right = make('div', page, '', 'one');
    const head = make('header', left); make('h2', head, title); make('p', head, `${all.filter((c) => c.ready).length} of ${all.length} you can make right now`);
    for (const g of new Set(all.map((c) => c.group))) {
      const part = make('section', left), row = (make('h3', part, g), make('div', part, '', 'row'));
      for (const c of all) if (c.group === g) { const b = press(row, '', () => { at = c.id; said = ''; show(); }); b.className = `tile${c.ready ? ' ready' : ''}${c === now ? ' on' : ''}`; b.setAttribute('aria-pressed', String(c === now)); picture(b, c.pic, ''); make('span', b, c.label); if (c.ready) make('em', b, 'Ready'); }
    }
    picture(right, now.pic, 'big'); make('h2', right, now.label); make('p', right, now.about);
    make('h3', right, 'It takes'); const list = make('ul', right);
    for (const n of now.needs) { const ok = n.have >= n.need, li = make('li', list, '', ok ? 'ok' : 'short'); picture(li, n.pic, ''); make('span', li, n.name); make('b', li, n.tool ? (ok ? 'You have it' : 'You need one') : `${n.have} of ${n.need}`); }
    const go = press(right, now.ready ? now.does ?? `Make ${now.label.toLowerCase()}` : now.why ?? now.starts ?? 'Something is missing', () => { said = now.act(); show(); }); go.className = 'go'; go.disabled = !now.ready && !now.starts;
    make('p', right, said, 'said').setAttribute('role', 'status');
  });
  return { show: () => { said = ''; show(); } };
}

/** Everything there is to do, and what you have done. */
export function createGoalsPage(root: HTMLElement, look: () => { done: ReadonlySet<GoalId>; now: GoalId | null; hordes: number; day: number; extra: number }) {
  return { show: () => again(root, () => {
    const { done, now, hordes, day, extra } = look(), bar = make('dl', root, '', 'facts');
    for (const [k, v] of [['Day', String(day)], ['Goals reached', `${TO_DO.filter((g) => done.has(g)).length} of ${TO_DO.length}`], ['Hordes survived', String(hordes)], ['Extra places in your pack', String(extra)]]) { const d = make('div', bar); make('dt', d, k); make('dd', d, v); }
    make('p', root, `Every horde you get through alive teaches you to carry more: ${MORE} more places in your pack, up to ${MOST}.`, 'more');
    const cols = make('div', root, '', 'chapters');
    CHAPTERS.forEach((name, i) => { const col = make('div', cols); make('h3', col, name); const list = make('ul', col); for (const id of TO_DO) { const g = GOALS[id]; if (g.in !== i) continue; const li = make('li', list, '', done.has(id) ? 'done' : id === now ? 'now' : ''); make('b', li, g.title); if (done.has(id)) make('span', li, 'Done'); else make('span', li, g.more); } });
  }) };
}

/** Who you play and how hard it is, before a new game. */
export function createWhoPage(root: HTMLElement, pick: (w: Who, level: LevelId) => void) {
  let level: LevelId = 'normal';
  const hard = make('div', root, '', 'levels'), told = make('p', root, '', 'more'), all = LEVEL_IDS.map((id) => { const b = press(hard, LEVELS[id].name, () => { level = id; mark(); }); return { id, b }; });
  hard.setAttribute('role', 'group'); hard.setAttribute('aria-label', 'How hard'); told.setAttribute('role', 'status');
  const mark = () => { for (const { id, b } of all) { b.setAttribute('aria-pressed', String(id === level)); b.classList.toggle('on', id === level); } told.textContent = LEVELS[level].told; }; mark();
  const row = make('div', root, '', 'heroes');
  for (const w of WHO) { const b = press(row, '', () => pick(w, level)), pic = make('img', b); pic.src = `${import.meta.env.BASE_URL}assets/players/${w}.webp`; pic.alt = ''; pic.width = 510; pic.height = 660; make('b', b, HEROES[w].name); make('span', b, HEROES[w].look); }
  make('p', root, 'The other one comes with you. Both can do the same things.', 'more');
}

/** Playing with a friend: both type the same code, and each picks who to be. `kept`: the code from last time. */
export function createTogetherPage(root: HTMLElement, kept: string, go: (code: string, who: Who) => void) {
  make('p', root, 'You and your friend type the same code. Make one up together: 4 to 8 letters or numbers.');
  const label = make('label', root, 'Room code', 'code'), input = make('input', label), told = make('p', root, '', 'told'); told.setAttribute('role', 'status');
  Object.assign(input, { type: 'text', value: kept, maxLength: 12, autocomplete: 'off', spellcheck: false }); input.setAttribute('autocapitalize', 'characters'); input.dataset.first = '';
  make('h3', root, 'Then pick who you want to be, and you are on your way');
  const row = make('div', root, '', 'heroes'), all = WHO.map((w) => { const b = press(row, '', () => { const code = codeOf(input.value); if (!code) { told.textContent = input.value.trim() ? 'That does not work as a code. 4 to 8 letters or numbers, and not the word TEST.' : 'Type a code first.'; input.focus(); return; } go(code, w); }), pic = make('img', b); pic.src = `${import.meta.env.BASE_URL}assets/players/${w}.webp`; pic.alt = ''; pic.width = 510; pic.height = 660; make('b', b, HEROES[w].name); make('span', b, HEROES[w].look); return b; });
  input.addEventListener('input', () => { told.textContent = ''; }); input.addEventListener('keydown', (e) => { if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); all[0].focus(); } });
  make('p', root, 'If you both pick the same one, whoever came first keeps it. It is the same town for both: the dead, the doors, what you take, what you build and the trucks. Nothing is saved. Your own game stays as it is.', 'more');
}

/** Facts and a few things to do: a box, a house of yours, and later traders or vehicles. */
export type Card = { title: string; text: string; facts: [string, string][]; groups: { name: string; acts: { label: string; on?: boolean; act(): string }[] }[]; /** What is written on it, for you to change. `set`: what it says now. `guess`: a name for it by what is inside. */ label?: { value: string; most: number; set(v: string): string; guess(): string }; /** More than one place to keep things in: which one you see. */ tabs?: { label: string; on: boolean; act(): void }[]; /** Two packs side by side, to hand things over: yours, then theirs. */ trade?: Trade; };
/** Said over two packs before anything is picked. */
const PICK = 'Choose something to hand it over.';
export type Trade = { packs: { name: string; stacks: Stack[]; places: number; /** Hands over what is in this place. What came of it, in words. */ give(i: number, all: boolean): string; /** Puts it in order. */ sort?(how: Sort): void }[]; /** More to do with the two of them. */ acts?: { label: string; act(): string }[]; keys: GearNow['keys']; /** Why nothing can change hands now, or ''. */ shut: string; /** Other words for handing over, where it is not to somebody. */ pick?: string; allText?: string };
/** Two packs side by side. `all`: whether a press hands over all of it; `show`: draws the page again; `root`: the page it stands on. */
export function drawTrade(into: HTMLElement, t: Trade, thumbs: Thumbs, { all, set, show, root }: { all: boolean; set(all: boolean): void; show(said?: string): void; root: HTMLElement }) {
  if (t.shut) { make('p', into, t.shut); return; }
  const row = make('div', into, '', 'acts'); for (const [label, v] of [[t.allText ?? 'Hand over all of it', true], ['One at a time', false]] as const) { const b = press(row, label, () => { set(v); show(); }); b.setAttribute('aria-pressed', String(all === v)); b.classList.toggle('on', all === v); }
  for (const a of t.acts ?? []) press(row, a.label, () => show(a.act()));
  const two = make('div', into, '', 'two'), more = make('p', into, '', 'more'), tell = (s: Stack | null) => { more.textContent = s ? about(s, t.keys) : t.pick ?? PICK; };
  t.packs.forEach((p, k) => {
    const half = make('div', two); make('h3', half, `${p.name}, ${placesIn(p.stacks)} of ${p.places}`);
    if (p.sort) sorts(half, p.name, p.sort, show);
    // the same place stays picked, or the last one, so pressing again never hands over something from the other pack
    const mine = () => [...root.querySelectorAll('.two > div')[k].querySelectorAll<HTMLButtonElement>('.bag button')];
    cells(half, thumbs, p.stacks, p.places, tell, (i) => { const at = Math.max(0, mine().indexOf(document.activeElement as HTMLButtonElement)); show(p.give(i, all)); const left = mine(); (left[Math.min(at, left.length - 1)] ?? root.querySelector('button'))?.focus({ preventScroll: true }); });
  });
  tell(null);
}
export function createCardPage(root: HTMLElement, look: () => Card, thumbs: Thumbs) {
  let all = true;
  const trade = (t: Trade) => drawTrade(root, t, thumbs, { all, set: (v) => { all = v; }, show, root });
  /** The words on it change as you type. */
  const labels = (l: NonNullable<Card['label']>, head: HTMLElement) => {
    const row = make('div', root, '', 'label'), field = make('label', row, 'Label '), i = make('input', field); i.type = 'text'; i.value = l.value; i.maxLength = l.most; i.placeholder = 'Write on it'; i.autocomplete = 'off'; i.spellcheck = false;
    i.addEventListener('input', () => { head.textContent = l.set(i.value); }); press(row, 'Name it by what is inside', () => show(l.guess()));
  };
  const show = (said = '') => again(root, () => {
    const c = look(), head = make('h3', root, c.title, 'big'); if (c.label) labels(c.label, head); if (c.tabs) { const row = make('div', root, '', 'sorts'); for (const t of c.tabs) { const b = press(row, t.label, () => { t.act(); show(); }); b.setAttribute('aria-pressed', String(t.on)); b.classList.toggle('on', t.on); } } if (c.text) make('p', root, c.text);
    if (c.facts.length) { const bar = make('dl', root, '', 'facts'); for (const [k, v] of c.facts) { const d = make('div', bar); make('dt', d, k); make('dd', d, v); } }
    const acts = () => { for (const q of c.groups) { make('h3', root, q.name); const row = make('div', root, '', 'acts'); for (const a of q.acts) { const b = press(row, a.label, () => show(a.act())); if (a.on !== undefined) { b.setAttribute('aria-pressed', String(a.on)); b.classList.toggle('on', a.on); } } } };
    if (c.trade) { trade(c.trade); make('p', root, said, 'note').setAttribute('role', 'status'); }
    acts();
    if (!c.trade) make('p', root, said, 'note').setAttribute('role', 'status');
  });
  return { show: () => show() };
}

export type Tools = {
  /** What can be moved up and down, and what it is now. */ sliders: { label: string; least: number; most: number; by: number; unit: string; now(): number; set(v: number): void }[]; /** Things for your place, put down in front of you. */ stands: { label: string; put(): string }[];
  /** The boxes to check. `set` says what that did, or why it could not. */ boxes: { label: string; about: string; on(): boolean; set(yes: boolean): string }[];
  hour(): number; setHour(h: number): void; dead(): number | null; setDead(n: number | null): void;
  /** How many did not fit. */ give(s: Stack): number; kit(): void; /** One of every weapon part. */ parts(): number; heal(): void; places(): { name: string; go(): void }[]; truck(): void; speed(): void; horde(): void; shutUp(): string; cabin(): string; /** A prep table and a lit fire barrel, and all it takes for eight patties. */ kitchen(): string; /** The build menu, which is locked in the game. */ building(): string; /** Ways to try playing together. Each loads the page again. */ together: { label: string; go(): void }[];
};
export function createTestPage(root: HTMLElement, o: Tools) {
  let gave: ItemId = 'rounds', many = 1, place = 0, said = '';
  const show = () => again(root, () => {
    make('p', root, 'Only for testing. It goes away when the game is released. What you change here is kept if you save afterwards.');
    const note = make('p', root, said, 'note'); note.setAttribute('role', 'status'); said = '';
    const say = (t: string) => { note.textContent = t; };
    const boxes = make('div', root, '', 'boxes');
    for (const b of o.boxes) { const l = make('label', boxes), c = make('input', l), t = make('span', l, b.label); c.type = 'checkbox'; c.checked = b.on(); make('small', t, b.about); c.addEventListener('change', () => { say(b.set(c.checked)); c.checked = b.on(); }); }
    const slides = make('div', root, '', 'ways'); for (const s of o.sliders) { const l = make('label', slides, `${s.label} `), i = make('input', l), t = make('span', l, `${s.now()} ${s.unit}`); i.type = 'range'; i.min = String(s.least); i.max = String(s.most); i.step = String(s.by); i.value = String(s.now()); i.addEventListener('input', () => { s.set(Number(i.value)); t.textContent = ` ${s.now()} ${s.unit}`; }); }
    const ways = make('div', root, '', 'ways');
    const pick = (label: string, all: [string, string][], at: string, on: (v: string) => void, into: HTMLElement = make('label', ways, `${label} `)) => { const s = make('select', into); s.setAttribute('aria-label', label); for (const [v, t] of all) make('option', s, t).value = v; s.value = at; s.addEventListener('change', () => on(s.value)); return into; };
    const row = (label: string) => { const r = make('div', ways, '', 'do'); make('span', r, label); return r; };
    const h = Math.floor(o.hour());
    pick('Time of day', Array.from({ length: 24 }, (_, i) => [String(i), clockText(i)]), String(h), (v) => { o.setHour(Number(v)); say(`It is ${clockText(Number(v))}`); });
    pick('How many of the dead', [['', 'As usual'], ...[0, 5, 12, 24, 40].map((n): [string, string] => [String(n), n ? String(n) : 'None'])], o.dead() === null ? '' : String(o.dead()), (v) => { o.setDead(v === '' ? null : Number(v)); say(v === '' ? 'Back to how the game has it' : `${v === '0' ? 'None' : v} of the dead around you`); });
    const g = row('Get an item'), names = ITEM_IDS.map((id): [string, string] => [id, ITEMS[id].name]).sort((a, b) => a[1].localeCompare(b[1]));
    pick('Item', names, gave, (v) => { gave = v as ItemId; }, g); pick('How many', [1, 5, 20].map((n) => [String(n), String(n)]), String(many), (v) => { many = Number(v); }, g);
    press(g, 'Get it', () => { const left = o.give({ id: gave, n: many }), got = many - left; say(got ? `${ITEMS[gave].name}: ${got} in your pack${left ? ', and then it was full' : ''}` : 'Your pack is full'); });
    const all = o.places(), p = row('Go to'); pick('Place', all.map((q, i) => [String(i), q.name]), String(place), (v) => { place = Number(v); }, p); press(p, 'Go', () => all[place].go());
    make('h3', root, 'Playing together, a first try'); make('p', root, 'A game of its own: your playthrough stays as it is, and nothing from in there is kept.', 'more'); const two = make('div', root, '', 'acts'); for (const t of o.together) press(two, t.label, t.go);
    const a = make('div', root, '', 'acts');
    press(a, 'Start a big night', () => { o.horde(); say('They are coming'); }); press(a, 'Board up the house I am in', () => say(o.shutUp())); press(a, 'Put up a cabin in front of me', () => say(o.cabin())); press(a, 'A place to cook in front of me', () => say(o.kitchen())); press(a, 'Open the build menu again', () => say(o.building()));
    for (const s of o.stands) press(a, s.label, () => say(s.put()));
    press(a, 'Into a truck, engine running', () => o.truck()); press(a, 'A full kit', () => { o.kit(); say('Rounds, food, water, medicine, a knife and a hatchet'); }); press(a, 'Every weapon part', () => { const n = o.parts(); say(n ? `${n} parts are in your pack. Put them on with the Weapons tab` : 'You have one of each already'); }); press(a, 'Heal, feed and rest me', () => { o.heal(); say('As good as new'); }); press(a, 'Speed test, 60 seconds', () => o.speed());
  });
  return { show };
}
