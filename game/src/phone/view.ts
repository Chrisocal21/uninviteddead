/**
 * The phone as you see it. In your hand its screen is a small page that lies right over the glass of the phone the game draws, and its camera fills your view.
 * The shell, a home screen of apps with one open at a time, is from Open Most Days (`game/src/phone/phone.ts`). What it may do and for how long is in `rules.ts`.
 */
import { nearestTo, type Button } from '../player/pad';
import type { Album, Photo } from './album';
import { ICONS, MOON, SUN } from './icons';
import { middleOf, moved, type Mark, type Middle } from './map';
import { APPS, BODY, LETTERS, LOW, NOTES, PHOTOS, ZOOMS, almanac, begin, boxOn, heading, percent, stamp, zoomed, type AppId, type Box, type Note, type When } from './rules';

/** What it asks the game. */
export type Asks = {
  time(): string; day(): number; hours(): number; now(): Omit<When, 'id'>; left(): number; plugged(): boolean;
  /** What goes on its map: the places you have found, the newest last. */ places(): readonly Mark[]; /** Draws the land there, this many metres across. */ map(into: HTMLCanvasElement, at: Middle, picked: string | null, across: number): void; /** How far the land goes from its middle (m). */ edge: number;
  /** Its camera comes up, or goes down again. */ lens(up: boolean): void; /** A note was written. */ wrote(notes: readonly Note[]): void; tick(): void;
};
type Page = { fill(): void; inside?(): string | null; out?(): void };
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, into: Element, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; into.append(e); return e; };
const set = (e: Element, t: string) => { if (e.textContent !== t) e.textContent = t; };
/** Press it once and it asks, press it again and it does. */
const sure = (into: Element, text: string, ask: string, act: () => void) => { let on = false; const b = make('button', into, 'gone', text), off = () => { on = false; b.textContent = text; b.classList.remove('sure'); }; b.type = 'button'; b.onclick = () => { if (!on) { on = true; b.textContent = ask; b.classList.add('sure'); return; } off(); act(); }; b.onblur = off; return { b, off }; };

export type PhoneView = ReturnType<typeof createPhone>;
export function createPhone(root: HTMLElement, lens: HTMLElement, asks: Asks, album: Album, notes: Note[]) {
  let on: AppId | null = null, out = false, up = 0, filming = false, zoom = 1, box: Box = boxOn(innerWidth, innerHeight), since = 0;
  const button = (into: Element, cls: string, text: string, press: () => void) => { const b = make('button', into, cls, text); b.type = 'button'; b.addEventListener('click', () => { asks.tick(); press(); }); return b; };
  root.tabIndex = -1;
  const screen = make('div', root, 'screen'), top = make('div', screen, 'status'), time = make('span', top), signs = make('span', top, 'signs'); make('span', signs, 'none', 'No service'); const left = make('span', signs), cell = make('i', signs, 'cell'), juice = make('b', cell);
  const home = make('div', screen, 'home'), clock = make('h2', home), today = make('p', home), warn = make('p', home, 'warn'), grid = make('div', home, 'apps');
  const view = make('div', screen, 'app'), head = make('div', view, 'head'), back_ = button(head, 'back', 'Home', () => back()), name = make('h2', head), body = make('div', view, 'body');
  const icons = new Map(APPS.map(({ id, name: called }) => { const b = button(grid, 'icon', '', () => go(id)), tile = make('i', b); b.dataset.app = id; tile.innerHTML = ICONS[id]; make('span', b, '', called); return [id, b]; }));
  const day = (w: When) => `${stamp(w)}${w.town ? `, ${w.town}` : ''}`;

  /** The photos, and one of them. */
  const photos = (into: HTMLElement): Page => {
    const none = make('p', into, 'small'), all = make('div', into, 'shots'), one = make('div', into, 'one'), pic = make('img', one), says = make('p', one, 'small'); let at: Photo | null = null, drawn = '';
    const turn = (by: number) => { const i = album.photos.indexOf(at!) + by; if (album.photos[i]) { at = album.photos[i]; del.off(); fill(); } }, row = make('div', one, 'row'), newer = button(row, '', 'Newer', () => turn(-1)), older = button(row, '', 'Older', () => turn(1));
    const del = sure(one, 'Delete this photo', 'Delete it for good?', () => { const p = at!, i = album.photos.indexOf(p); void album.remove(p.id); at = album.photos[i] ?? album.photos[i - 1] ?? null; fill(); });
    return {
      fill() {
        one.hidden = !at; all.hidden = !!at; none.hidden = !!at; const key = album.photos.map((p) => p.id).join();
        set(none, album.photos.length ? `${album.photos.length} of ${PHOTOS}${album.kept ? '' : '. This browser will not keep them once you close the page'}` : 'No photos yet. Take some with the camera.');
        if (key !== drawn) { drawn = key; all.replaceChildren(...album.photos.map((p) => { const b = document.createElement('button'), i = make('img', b); b.type = 'button'; i.src = p.url; i.alt = ''; b.setAttribute('aria-label', `Photo, ${day(p)}`); b.onclick = () => { asks.tick(); at = p; del.off(); turned(); }; return b; })); }
        if (at) { if (pic.src !== at.url) pic.src = at.url; pic.alt = `Photo, ${day(at)}`; set(says, day(at)); newer.disabled = at === album.photos[0]; older.disabled = at === album.photos.at(-1); }
      },
      inside: () => (at ? 'Photo' : null), out() { at = null; del.off(); },
    };
  };
  /** The notes, and one of them to write on. */
  const written = (into: HTMLElement): Page => {
    const list = make('div', into, 'list'), one = make('div', into, 'one'), says = make('p', one, 'small'), text = make('textarea', one), few = make('p', list, 'small'); let at: Note | null = null, drawn = '';
    text.maxLength = LETTERS; text.setAttribute('aria-label', 'Your note'); text.placeholder = 'Write here'; text.spellcheck = false; text.oninput = () => { if (at) { at.text = text.value; asks.wrote(notes); } };
    const open = (n: Note) => { at = n; text.value = n.text; del.off(); turned(); text.focus(); }, fresh = button(list, 'new', 'New note', () => { const n = begin(notes, asks.now()); if (n) open(n); }), rows = make('div', list, 'rows');
    const drop = (n: Note) => { const i = notes.indexOf(n); if (i >= 0) notes.splice(i, 1); asks.wrote(notes); }, del = sure(one, 'Delete this note', 'Delete it for good?', () => { drop(at!); at = null; turned(); });
    return {
      fill() {
        one.hidden = !at; list.hidden = !!at; fresh.disabled = notes.length >= NOTES; set(few, notes.length >= NOTES ? 'No room for more. Delete one first.' : notes.length ? '' : 'Nothing written down yet.'); few.hidden = !few.textContent;
        const key = notes.map((n) => `${n.id}${heading(n.text)}`).join('|'); if (key !== drawn) { drawn = key; rows.replaceChildren(...notes.map((n) => { const b = document.createElement('button'); b.type = 'button'; make('b', b, '', heading(n.text)); make('small', b, '', day(n)); b.onclick = () => { asks.tick(); open(n); }; return b; })); }
        if (at) set(says, day(at));
      },
      inside: () => (at ? 'Note' : null), out() { if (at && !at.text.trim()) drop(at); at = null; del.off(); },
    };
  };
  const land = (into: HTMLElement): Page => {
    let across = 320, at: Middle | null = null, picked: string | null = null, held: { x: number; y: number } | null = null; const c = make('canvas', into), row = make('div', into, 'row'), by = (k: number) => { across = Math.min(1280, Math.max(80, across * k)); fill(); }, near = button(row, '', 'Closer', () => by(0.5)), far = button(row, '', 'Wider', () => by(2));
    const next = button(row, '', 'Next', () => { const all = asks.places(); if (!all.length) return; const m = all[(all.findIndex((q) => q.id === picked) + 1) % all.length]; picked = m.id; at = middleOf(m); fill(); }), say = make('p', into, 'small'); next.setAttribute('aria-label', 'Next place');
    c.style.touchAction = 'none'; c.style.cursor = 'grab';
    c.onpointerdown = (e) => { held = { x: e.clientX, y: e.clientY }; c.setPointerCapture(e.pointerId); }; c.onpointerup = c.onpointercancel = () => { held = null; };
    c.onpointermove = (e) => { if (!held || !at) return; const m = across / c.clientWidth; at = moved(at, (held.x - e.clientX) * m, (held.y - e.clientY) * m, asks.edge); held = { x: e.clientX, y: e.clientY }; fill(); };
    return {
      fill() {
        const all = asks.places(); if (!at) { const last = all.at(-1); at = last ? middleOf(last) : { u: 0, v: 0 }; picked = last?.id ?? null; }
        near.disabled = across <= 80; far.disabled = across >= 1280; next.disabled = all.length < 2; set(say, all.some((m) => m.what === 'place') ? 'No service, so it cannot tell where you are. It keeps the places you have found.' : 'No service, so it cannot tell where you are. Places go on it once you have found them.'); asks.map(c, at, picked, across);
      }, out() { at = null; held = null; },
    };
  };
  const sky = (into: HTMLElement): Page => {
    make('p', into, 'big none', 'No service'); make('p', into, 'small', 'The weather cannot be updated. The sun and the moon it works out by itself.');
    const card = make('div', into, 'card'), pic = make('i', card), next = make('b', card), list = make('dl', into), row = (t: string) => { const d = make('div', list); make('dt', d, '', t); return make('dd', d); }, light = row('First light'), dark = row('Dark'), moon = row('Moon'); let was: boolean | null = null;
    return { fill() { const a = almanac(asks.hours()); if (a.night !== was) { was = a.night; pic.innerHTML = a.night ? MOON : SUN; } set(next, a.next); set(light, a.light); set(dark, a.dark); set(moon, a.moon); } };
  };
  const calls = (into: HTMLElement): Page => { make('p', into, 'big none', 'No service'); make('p', into, 'small', 'No calls, no messages, no network. Nothing gets through.'); return { fill() {} }; };

  const pages = new Map<AppId, Page & { box: HTMLElement }>();
  for (const [id, page] of [['photos', photos], ['notes', written], ['map', land], ['weather', sky], ['calls', calls]] as const) { const b = make('section', body); b.hidden = true; b.dataset.app = id; pages.set(id, { box: b, ...page(b) }); }
  const show = (id: AppId | null) => { if (on) pages.get(on)?.out?.(); on = id; home.hidden = id !== null; view.hidden = id === null; for (const [k, p] of pages) p.box.hidden = k !== id; body.scrollTop = 0; fill(); };
  /** A page opened or closed one inside itself. */
  function turned() { fill(); body.scrollTop = 0; root.focus({ preventScroll: true }); }
  function go(id: AppId) { if (id === 'camera') film(true); else { show(id); root.focus({ preventScroll: true }); } }
  /** One step back. False: it was on its home screen already. */
  function back(): boolean {
    if (filming) { film(false); return true; } if (!on) return false;
    const p = pages.get(on)!; if (p.inside?.()) { p.out?.(); turned(); } else { const was = on; show(null); icons.get(was)?.focus({ preventScroll: true }); } return true;
  }
  function fill() {
    const b = asks.left(), low = b <= LOW && !asks.plugged(); set(time, asks.time()); set(left, percent(b)); juice.style.width = percent(b); cell.classList.toggle('low', low); cell.classList.toggle('on', asks.plugged()); if (filming) { set(cost, percent(b)); return; }
    if (on) { const p = pages.get(on)!, app = APPS.find((a) => a.id === on)!.name, inside = p.inside?.() ?? null; p.fill(); set(name, inside ?? app); set(back_, inside ? app : 'Home'); return; }
    set(clock, asks.time()); set(today, `Day ${asks.day()}`); set(warn, asks.plugged() ? 'Charging' : low ? 'Battery low. A truck with its engine on charges it, or a running generator' : ''); warn.hidden = !warn.textContent;
  }

  // the camera
  make('div', lens, 'marks'); const row = make('p', lens, 'row'); make('span', row, '', 'No service'); const cost = make('span', row), count = make('p', lens, 'count'), near = make('p', lens, 'zoom'), tip = make('p', lens, 'tip'), flash = make('div', lens, 'flash'), told = make('p', lens, 'told');
  const counts = () => { set(count, `${album.photos.length} of ${PHOTOS}`); set(near, ZOOMS.map((z) => (z === zoom ? `[${z}x]` : `${z}x`)).join('  ')); };
  function film(yes: boolean) {
    if (filming === yes) return; filming = yes; lens.hidden = !yes; root.hidden = yes || !out; document.body.classList.toggle('lens', yes); zoom = 1; set(told, album.full ? 'The phone is full. Delete a photo first' : ''); counts(); lens.animate([{ background: '#000' }, { background: '#0000' }], { duration: 260 }); asks.lens(yes); fill();
  }
  const size = () => { box = boxOn(innerWidth, innerHeight); const rim = (box.tall * BODY.rim) / BODY.tall; Object.assign(root.style, { left: `${box.left + rim}px`, top: `${box.top + rim}px`, width: `${box.wide - 2 * rim}px`, height: `${box.tall - 2 * rim}px`, borderRadius: `${(box.tall * (BODY.round - BODY.rim)) / BODY.tall}px`, fontSize: `${box.tall / 48}px` }); };
  addEventListener('resize', size); size(); show(null);
  root.addEventListener('keydown', (e) => { if (e.code === 'Escape' && e.target instanceof HTMLTextAreaElement) { e.preventDefault(); e.stopPropagation(); back(); } });

  return {
    /** It is in your hand, or on its way there. */ get out() { return out; }, /** Its camera is at your eye. */ get lens() { return filming; }, get zoom() { return zoom; }, get box() { return box; }, /** 0 in your pocket, 1 in front of you. */ get up() { return up; },
    show() { out = true; show(null); root.hidden = false; root.focus({ preventScroll: true }); }, hide() { film(false); if (on) show(null); out = false; if (root.contains(document.activeElement)) (document.activeElement as HTMLElement).blur(); }, back, go,
    /** Every frame. */
    update(dt: number, still = false) {
      up = still ? Number(out) : Math.min(1, Math.max(0, up + (out ? dt / 0.3 : -dt / 0.22))); if (!out && !up && !root.hidden) root.hidden = true;
      const y = (1 - this.eased) * innerHeight, t = y ? `translateY(${y.toFixed(1)}px)` : ''; if (root.style.transform !== t) root.style.transform = t;
      if (out && (since += dt) > 0.25) { since = 0; fill(); }
    },
    /** The same, slowing down as it comes to rest. */ get eased() { return 1 - (1 - up) ** 3; },
    nearer(by: number) { const to = zoomed(zoom, by); if (to === zoom) return; zoom = to; asks.tick(); counts(); },
    /** What the buttons are called. */ tips(text: string) { set(tip, text); },
    /** A photo was taken, or could not be. */
    took(ok: boolean, text = '') { if (ok) flash.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 320, easing: 'ease-out' }); set(told, text); counts(); },
    /** A button of a controller. False: nothing to go back to. */
    button(b: Button): boolean {
      if (b === 'B') return back(); if (b === 'Menu' || b === 'View') return false;
      const all = [...root.querySelectorAll<HTMLElement>('button, textarea')].filter((e) => e.offsetParent && !(e as HTMLButtonElement).disabled), at = document.activeElement as HTMLElement, i = all.indexOf(at);
      if (b === 'A') { if (i >= 0) at.click(); return true; } if (!/^(Up|Down|Left|Right)$/.test(b)) return true;
      const to = i < 0 ? all[on ? Math.min(1, all.length - 1) : 0] : all[nearestTo(at.getBoundingClientRect(), all.map((e) => e.getBoundingClientRect()), b)]; to?.focus({ preventScroll: true }); to?.scrollIntoView({ block: 'nearest' }); return true;
    },
    fill,
  };
}
