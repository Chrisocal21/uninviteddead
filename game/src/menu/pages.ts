/** What is on the pause menu's own tabs: the map, your pack, your companion, and the test tools. Each is drawn afresh when its tab opens. */
import { ITEMS, ITEM_IDS, PLACES, type ItemId, type Stack } from '../loot/loot';
import { clockText } from '../life/needs';
import { HEROES, WHO, type Who } from '../friend/duo';
import { onMap } from '../hud/rules';
import type { Picture } from '../hud/minimap';
import type { Thumbs } from '../hud/thumbs';
import { AREAS, BUILT, REGION } from './region';
import { ZOOMS, about, hold, type Hold } from './rules';

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, into: HTMLElement, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; into.append(e); return e; };
const press = (into: HTMLElement, text: string, act: () => void) => { const b = make('button', into, text); b.type = 'button'; b.addEventListener('click', act); return b; };
/** Draws it again without losing which button you were on. */
const again = (root: HTMLElement, fill: () => void) => { const at = [...root.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement); root.replaceChildren(); fill(); if (at >= 0) root.querySelectorAll('button')[at]?.focus({ preventScroll: true }); };

/** `far`: a place name, written without a dot. */
export type Mark = { x: number; y: number; z: number; what: 'friend' | 'truck' | 'bed' | 'home' | 'place'; name: string };
export type MapNow = { you: { x: number; y: number; z: number; yaw: number }; marks: Mark[] };
const COLORS: Record<Mark['what'], string> = { friend: '#f1ede4', truck: '#7fb0cf', bed: '#d3b66a', home: '#e08a5c', place: '#f1ede4' };
export function createMapPage(root: HTMLElement, { pieces, side, half, top, bottom }: Picture, look: () => MapNow) {
  const box = make('div', root, '', 'chart'), canvas = make('canvas', box), key = make('aside', root), g = canvas.getContext('2d', { alpha: false })!;
  const near: Hold = { u: 0, v: 0, zoom: 1.15 }, off = (REGION.west + REGION.east) / 2, far: Hold = { u: -off, v: 0, zoom: 1 };
  /** `wide`: the whole valley and where the game could grow, instead of the land you can walk. `area`: the one you chose. */
  let at = near, now: MapNow | null = null, w = 0, h = 0, dpr = 1, wide = false, area = -1, valley: HTMLImageElement | null = null;
  const land = () => (wide ? { half: (REGION.east - REGION.west) / 2, top: REGION.north, bottom: REGION.south } : { half, top, bottom });
  /** Pixels to a metre with the window just filled: no empty edges. */
  const fit = () => { const l = land(); return Math.max(w / (l.half * 2), h / (l.bottom - l.top)); };
  /** All of the square can be seen at once, with dark at the sides. The valley always fills the window. */
  const least = () => (wide ? 1 : Math.min(w / (half * 2), h / (bottom - top)) / fit());
  const drawValley = () => {
    Object.assign(at, hold(at, land(), w, h, fit(), least()));
    const k = fit() * at.zoom, X = (x: number) => (x - off - at.u) * k + w / 2, Y = (z: number) => (z - at.v) * k + h / 2, em = parseFloat(getComputedStyle(box).fontSize);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingQuality = 'high'; g.fillStyle = '#0d1213'; g.fillRect(0, 0, w, h);
    if (valley?.complete && valley.naturalWidth) g.drawImage(valley, X(REGION.west), Y(REGION.north), (REGION.east - REGION.west) * k, (REGION.south - REGION.north) * k);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    AREAS.forEach((a, i) => {
      const x = X(a.x), y = Y(a.z), r = a.r * k, on = i === area;
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = on ? '#e08a5c55' : '#ece0c226'; g.fill(); g.setLineDash(on ? [] : [em * 0.5, em * 0.35]); g.lineWidth = on ? 3 : 2; g.strokeStyle = on ? '#f0a071' : '#ece0c2'; g.stroke(); g.setLineDash([]);
      if (i) word(a.name, x, a.up ? y - r - em * 0.9 : y + r + em * 0.9, `400 ${em * 1.15}px "IM Fell Double Pica", Georgia, serif`);
    });
    const s = Math.max(em * 0.55, BUILT * k), x = X(0), y = Y(0); g.fillStyle = '#fff'; g.strokeStyle = '#0a0e11'; g.lineWidth = 2; g.fillRect(x - s / 2, y - s / 2, s, s); g.strokeRect(x - s / 2, y - s / 2, s, s);
    word('Concrete, you are here', x, y - Math.max(s / 2, AREAS[0].r * k) - em * 0.8, `500 ${em}px "Roboto Condensed", Arial, sans-serif`);
  };
  const word = (t: string, x: number, y: number, font = '') => { if (font) g.font = font; g.lineWidth = 3.5; g.strokeStyle = '#0a0e11cc'; g.strokeText(t, x, y); g.fillStyle = '#f1ede4'; g.fillText(t, x, y); };
  const draw = () => {
    if (!now || !w || !h) return;
    if (wide) return drawValley();
    Object.assign(at, hold(at, land(), w, h, fit(), least()));
    const k = fit() * at.zoom, X = (u: number) => (u - at.u) * k + w / 2, Y = (v: number) => (v - at.v) * k + h / 2;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingQuality = 'high'; g.fillStyle = '#0d1213'; g.fillRect(0, 0, w, h);
    for (const p of pieces) { const x = X(p.u), y = Y(p.v), s = side * k; if (x < w && y < h && x + s > 0 && y + s > 0) g.drawImage(p.image, x, y, s + 0.5, s + 0.5); }
    const em = parseFloat(getComputedStyle(box).fontSize); g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const m of now.marks) {
      const { u, v } = onMap(m.x, m.y, m.z), x = X(u), y = Y(v);
      if (m.what === 'place') { g.font = `400 ${em * 1.15}px "IM Fell Double Pica", Georgia, serif`; g.textAlign = 'center'; word(m.name, x, y - em * 1.5); continue; }
      g.beginPath(); g.arc(x, y, em * 0.42, 0, 7); g.fillStyle = COLORS[m.what]; g.fill(); g.lineWidth = 2; g.strokeStyle = '#0a0e11'; g.stroke();
      g.font = `500 ${em * 0.95}px "Roboto Condensed", Arial, sans-serif`; g.textAlign = 'left'; word(m.name, x + em * 0.7, y);
    }
    const { u, v } = onMap(now.you.x, now.you.y, now.you.z), r = em * 0.85;
    g.save(); g.translate(X(u), Y(v)); g.rotate(-now.you.yaw); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.72, r * 0.8); g.lineTo(0, r * 0.4); g.lineTo(-r * 0.72, r * 0.8); g.closePath(); g.lineWidth = 3; g.strokeStyle = '#0a0e11'; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.restore();
  };
  const me = () => { if (now) Object.assign(near, onMap(now.you.x, now.you.y, now.you.z)); draw(); };
  const show = (to: boolean) => { wide = to; at = wide ? far : near; if (wide && !valley) { valley = new Image(); valley.onload = draw; valley.src = REGION.src; } side_(); draw(); };
  /** Goes to an area, or back out to the whole valley if you are on it already. */
  const pick = (i: number) => { area = area === i ? -1 : i; if (area < 0) Object.assign(far, { u: -off, v: 0, zoom: 1 }); else Object.assign(far, { u: AREAS[i].x - off, v: AREAS[i].z, zoom: 2.6 }); side_(); draw(); };
  /** `x`, `y`: the spot that stays put, from the middle (px). */
  const zoom = (by: number, x = 0, y = 0) => { const was = fit() * at.zoom; at.zoom = Math.min(ZOOMS[1], Math.max(least(), at.zoom * by)); const k = fit() * at.zoom; at.u += x / was - x / k; at.v += y / was - y / k; draw(); };
  const pan = (x: number, y: number) => { const k = fit() * at.zoom; at.u += x / k; at.v += y / k; draw(); };
  new ResizeObserver(() => { w = box.clientWidth; h = box.clientHeight; dpr = Math.min(2, devicePixelRatio); if (!w || !h) return; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); draw(); }).observe(box);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY > 0 ? 1 / 1.25 : 1.25, e.offsetX - w / 2, e.offsetY - h / 2); }, { passive: false });
  canvas.addEventListener('pointerdown', (e) => canvas.setPointerCapture(e.pointerId));
  canvas.addEventListener('pointermove', (e) => { if (e.buttons & 1) pan(-e.movementX, -e.movementY); });
  const side_ = () => again(key, () => {
        press(key, wide ? 'Back to Concrete' : 'Where it could grow', () => show(!wide)).className = 'wide';
        make('p', key, wide ? 'The Skagit Valley' : 'Concrete, WA', 'where');
        if (wide) make('p', key, area < 0 ? 'Ideas for later. Only Concrete, the white square, is built today.' : AREAS[area].what, 'more');
        press(key, 'Closer', () => zoom(1.4)); press(key, 'Further out', () => zoom(1 / 1.4));
        if (wide) {
          AREAS.forEach((a, i) => { const b = press(key, a.name, () => pick(i)); b.className = i === area ? 'area on' : 'area'; b.setAttribute('aria-pressed', String(i === area)); });
          return;
        }
        press(key, 'Find me', me);
        const list = make('ul', key); make('li', list, 'You', 'you');
        for (const m of now!.marks) if (m.what !== 'place') { const li = make('li', list, m.name); li.style.setProperty('--dot', COLORS[m.what]); }
  });
  return {
    zoom, pan,
    show() {
      const fresh = !now; now = look(); side_();
      if (fresh) me(); else draw();
    },
  };
}

/** What is in a pack, a place each. `press`: what clicking one does, if anything. */
function cells(grid: HTMLElement, thumbs: Thumbs, stacks: Stack[], places: number, tell: (s: Stack | null) => void, press?: (i: number) => void) {
  for (let i = 0; i < places; i++) {
    const s = stacks[i];
    if (!s) { make('div', grid, '', 'cell empty'); continue; }
    const b = make('button', grid, '', 'cell'), pic = make('i', b), css = thumbs.css(s.id); b.type = 'button'; if (css) pic.style.background = css; else pic.className = 'none';
    make('span', b, ITEMS[s.id].name); if (s.n > 1) make('b', b, String(s.n));
    b.addEventListener('focus', () => tell(s)); b.addEventListener('pointerenter', () => tell(s)); b.addEventListener('pointerleave', () => tell(null)); b.addEventListener('blur', () => tell(null));
    if (press) b.addEventListener('click', () => press(i));
  }
}

export type GearNow = { stacks: Stack[]; /** What is in your hands and the guns. */ held: [string, string][]; note: string; /** What the keys are called now. */ keys: { eat: string; medicine: string } };
export function createGearPage(root: HTMLElement, thumbs: Thumbs, look: () => GearNow) {
  return { show() {
    const { stacks, held, note, keys } = look(); root.replaceChildren();
    const bar = make('dl', root, '', 'facts'); for (const [k, v] of held) { const d = make('div', bar); make('dt', d, k); make('dd', d, v); }
    make('h3', root, `Pack, ${stacks.length} of ${PLACES} places used`);
    const grid = make('div', root, '', 'bag'), more = make('p', root, '', 'more'), tell = (s: Stack | null) => { more.textContent = s ? about(s, keys) : note; };
    cells(grid, thumbs, stacks, PLACES, tell); tell(null);
  } };
}

/** Who you play, before a new game. */
export function createWhoPage(root: HTMLElement, pick: (w: Who) => void) {
  const row = make('div', root, '', 'heroes');
  for (const w of WHO) { const b = press(row, '', () => pick(w)), pic = make('img', b); pic.src = `${import.meta.env.BASE_URL}assets/players/${w}.webp`; pic.alt = ''; pic.width = 510; pic.height = 660; make('b', b, HEROES[w].name); make('span', b, HEROES[w].look); }
  make('p', root, 'The other one comes with you. Both can do the same things.', 'more');
}

/** Facts and a few things to do: enough for a companion now, and for traders or vehicles later. */
export type Card = { title: string; text: string; facts: [string, string][]; groups: { name: string; acts: { label: string; on?: boolean; act(): string }[] }[]; /** Two packs side by side, to hand things over: yours, then theirs. */ trade?: Trade };
export type Trade = { packs: { name: string; stacks: Stack[]; places: number; /** Hands over what is in this place. What came of it, in words. */ give(i: number, all: boolean): string }[]; keys: GearNow['keys']; /** Why nothing can change hands now, or ''. */ shut: string };
export function createCardPage(root: HTMLElement, look: () => Card, thumbs: Thumbs) {
  let all = true;
  const trade = (t: Trade) => {
    if (t.shut) { make('p', root, t.shut); return; }
    const row = make('div', root, '', 'acts'); for (const [label, v] of [['Hand over all of it', true], ['One at a time', false]] as const) { const b = press(row, label, () => { all = v; show(); }); b.setAttribute('aria-pressed', String(all === v)); b.classList.toggle('on', all === v); }
    const two = make('div', root, '', 'two'), more = make('p', root, '', 'more'), tell = (s: Stack | null) => { more.textContent = s ? about(s, t.keys) : 'Choose something to hand it over.'; };
    t.packs.forEach((p, k) => {
      const half = make('div', two); make('h3', half, `${p.name}, ${p.stacks.length} of ${p.places}`);
      // the same place stays picked, or the last one, so pressing again never hands over something from the other pack
      cells(make('div', half, '', 'bag'), thumbs, p.stacks, p.places, tell, (i) => { show(p.give(i, all)); const left = [...root.querySelectorAll('.two .bag')[k].querySelectorAll('button')]; (left[Math.min(i, left.length - 1)] ?? root.querySelector('button'))?.focus({ preventScroll: true }); });
    });
    tell(null);
  };
  const show = (said = '') => again(root, () => {
    const c = look(); make('h3', root, c.title, 'big'); if (c.text) make('p', root, c.text);
    if (c.facts.length) { const bar = make('dl', root, '', 'facts'); for (const [k, v] of c.facts) { const d = make('div', bar); make('dt', d, k); make('dd', d, v); } }
    if (c.trade) { trade(c.trade); make('p', root, said, 'note').setAttribute('role', 'status'); }
    for (const q of c.groups) { make('h3', root, q.name); const row = make('div', root, '', 'acts'); for (const a of q.acts) { const b = press(row, a.label, () => show(a.act())); if (a.on !== undefined) { b.setAttribute('aria-pressed', String(a.on)); b.classList.toggle('on', a.on); } } }
    if (!c.trade) make('p', root, said, 'note').setAttribute('role', 'status');
  });
  return { show: () => show() };
}

export type Tools = {
  hour(): number; setHour(h: number): void; dead(): number | null; setDead(n: number | null): void; safe(): boolean; setSafe(yes: boolean): void;
  /** How many did not fit. */ give(s: Stack): number; kit(): void; heal(): void; places(): { name: string; go(): void }[]; truck(): void; speed(): void;
};
export function createTestPage(root: HTMLElement, o: Tools) {
  let gave: ItemId = 'rounds', many = 1, place = 0, said = '';
  const show = () => again(root, () => {
    make('p', root, 'Only for testing. Players of the live game do not see this tab. What you change here is kept if you save afterwards.');
    const note = make('p', root, said, 'note'); note.setAttribute('role', 'status'); said = '';
    const say = (t: string) => { note.textContent = t; };
    const ways = make('div', root, '', 'ways');
    const pick = (label: string, all: [string, string][], at: string, on: (v: string) => void, into: HTMLElement = make('label', ways, `${label} `)) => { const s = make('select', into); s.setAttribute('aria-label', label); for (const [v, t] of all) make('option', s, t).value = v; s.value = at; s.addEventListener('change', () => on(s.value)); return into; };
    const row = (label: string) => { const r = make('div', ways, '', 'do'); make('span', r, label); return r; };
    const h = Math.floor(o.hour());
    pick('Time of day', Array.from({ length: 24 }, (_, i) => [String(i), clockText(i)]), String(h), (v) => { o.setHour(Number(v)); say(`It is ${clockText(Number(v))}`); });
    pick('How many of the dead', [['', 'As usual'], ...[0, 5, 12, 24, 40].map((n): [string, string] => [String(n), n ? String(n) : 'None'])], o.dead() === null ? '' : String(o.dead()), (v) => { o.setDead(v === '' ? null : Number(v)); say(v === '' ? 'Back to how the game has it' : `${v === '0' ? 'None' : v} of the dead around you`); });
    pick('Nothing can hurt you', [['off', 'Off'], ['on', 'On']], o.safe() ? 'on' : 'off', (v) => { o.setSafe(v === 'on'); say(v === 'on' ? 'Safe, fed and rested' : 'You can be hurt again'); });
    const g = row('Get an item'), names = ITEM_IDS.map((id): [string, string] => [id, ITEMS[id].name]).sort((a, b) => a[1].localeCompare(b[1]));
    pick('Item', names, gave, (v) => { gave = v as ItemId; }, g); pick('How many', [1, 5, 20].map((n) => [String(n), String(n)]), String(many), (v) => { many = Number(v); }, g);
    press(g, 'Get it', () => { const left = o.give({ id: gave, n: many }), got = many - left; say(got ? `${ITEMS[gave].name}: ${got} in your pack${left ? ', and then it was full' : ''}` : 'Your pack is full'); });
    const all = o.places(), p = row('Go to'); pick('Place', all.map((q, i) => [String(i), q.name]), String(place), (v) => { place = Number(v); }, p); press(p, 'Go', () => all[place].go());
    const a = make('div', root, '', 'acts');
    press(a, 'Into a truck, engine running', () => o.truck()); press(a, 'A full kit', () => { o.kit(); say('Rounds, food, water, medicine, a knife and a hatchet'); }); press(a, 'Heal, feed and rest me', () => { o.heal(); say('As good as new'); }); press(a, 'Speed test, 60 seconds', () => o.speed());
  });
  return { show };
}
