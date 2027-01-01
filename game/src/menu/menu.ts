/** The home menu and the pause menu, in the look of the HUD. What they offer is worked out in `rules.ts`. */
import { PAGES, entries, isPage, saveLine, step, tabs, when, type Entry, type Item, type Page } from './rules';
import { nearestTo, type Button } from '../player/pad';

const HELP = { list: [['Up', ''], ['Down', 'Move'], ['Enter', 'Select']], page: [['Esc', 'Back']] }, PADS = { list: [['D-pad', 'Move'], ['A', 'Select']], page: [['D-pad', 'Move and change'], ['A', 'Select'], ['B', 'Back']] };
const WHO = [['Arrows', 'Move'], ['Enter', 'Select'], ['Esc', 'Back']], PAUSED = [['Q', ''], ['E', 'Tabs'], ['Arrows', 'Move'], ['Enter', 'Select'], ['Esc', 'Back to the game']], PADDED = [['LB', ''], ['RB', 'Tabs'], ['D-pad', 'Move and change'], ['A', 'Select'], ['B', 'Resume']];
/** Somebody is writing on this: the keys are letters. */
export const writing = (e: EventTarget | null) => (e instanceof HTMLInputElement && e.type === 'text') || e instanceof HTMLTextAreaElement;
/** What fills a tab, each time it opens. `stick`: the right stick over it (px), `zoom`: the triggers. */
export type Filler = { show(): void; stick?(x: number, y: number): void; zoom?(by: number): void; /** A press on the right stick: back to where you are. */ home?(): void };
/** How things stand, asked for each time the menu opens. */
export type Now = { hours: number; title: string; more: string; vitals: [string, number][]; /** Closing the game now loses nothing. */ safe: boolean; horde: boolean; /** About the graphics, or ''. */ note: string };

export function createMenu(cover: HTMLElement, on: { play(): void; /** You are stuck in something. */ loose(): void; /** A place to begin a new game. */ fresh(): void; /** The games there are. */ load(): void; quit(): void; /** Hands on the way into this room. What came of it, for the button. */ invite?(): Promise<string>; /** Out of the room. */ alone?(): void }, testing = false, room: { far: boolean } | null = null) {
  const $ = <T extends HTMLElement = HTMLElement>(q: string) => cover.querySelector<T>(q)!;
  const go = $('#go'), page = $('#page'), title = $('#page h2'), back = $<HTMLButtonElement>('#back'), saved = $('#saved'), help = $('#help'), state = $('#state'), name = $('h1 span'), strip = $('#tabs');
  const fill = new Map<Page, Filler>(), heads = new Map<Page, HTMLButtonElement>(); let last: Page = 'map', first = '';
  for (const t of tabs(testing)) {
    const b = document.createElement('button');
    b.type = 'button'; b.id = `tab-${t}`; b.textContent = PAGES[t];
    b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'page');
    b.addEventListener('click', () => show(t)); strip.append(b); heads.set(t, b);
  }
  /** The next tab, or the one before. */
  const turn = (by: number) => { const all = tabs(testing); sure = null; label(); show(all[step(all.indexOf(last), by, all.length)]); heads.get(last)!.focus({ preventScroll: true }); };
  const buttons = new Map<Item, HTMLButtonElement>([['play', $<HTMLButtonElement>('#walk')]]);
  const called: Record<Page, string> = { ...PAGES }; let started = false, open: Page | null = null, /** The line of the list that opened your games. */ from: Item = 'fresh', sure: Item | null = null, save: number | null = null, now: Now | null = null, list: Entry[] = [], ready = false, came = false, pad: ((b: Button) => string) | null = null;

  const label = () => { for (const e of list) { const b = buttons.get(e.id)!; b.textContent = sure === e.id ? e.sure! : e.label; b.classList.toggle('sure', sure === e.id); } };
  const press = (e: Entry) => {
    if (e.sure && sure !== e.id) { sure = e.id; label(); return; }
    sure = null; label();
    if (isPage(e.id)) show(e.id, true);
    else if (e.id === 'play') on.play(); else if (e.id === 'loose') on.loose(); else if (e.id === 'fresh') on.fresh(); else if (e.id === 'load') on.load(); else if (e.id === 'alone') on.alone?.(); else if (e.id === 'invite') { const b = buttons.get('invite')!; void on.invite?.().then((said) => { b.textContent = said; setTimeout(label, 5000); }); } else on.quit();
  };
  const button = (id: Item) => {
    let b = buttons.get(id);
    if (!b) { b = document.createElement('button'); b.type = 'button'; buttons.set(id, b); }
    const it = b; it.onpointermove = () => { if (!it.disabled && document.activeElement !== it && !open) it.focus({ preventScroll: true }); }; // one thing lit at a time, by mouse or by key
    return b;
  };
  const line = (tag: string, text: string, into: HTMLElement) => { const e = document.createElement(tag); e.textContent = text; into.append(e); return e; };
  const draw = () => {
    list = entries({ started, saved: save !== null, came, room, safe: now?.safe }); sure = null;
    go.replaceChildren(...list.map((e) => { const b = button(e.id); b.onclick = () => press(e); b.onblur = () => { if (sure === e.id) { sure = null; label(); } }; if (isPage(e.id)) b.setAttribute('aria-controls', 'page'); return b; }));
    label();
    cover.classList.toggle('paused', started); strip.hidden = !started;
    name.textContent = started ? 'Paused' : ''; // the name itself is a picture
    saved.textContent = ready ? saveLine({ started, hours: save, now: now?.hours ?? 0, safe: now?.safe, horde: now?.horde }) : '';
    state.hidden = !started || !now;
    state.replaceChildren();
    if (!started || !now) return;
    line('p', when(now.hours), state).className = 'when';
    if (now.title) { const p = line('p', '', state); p.className = 'aim'; line('b', now.title, p); line('span', now.more, p); }
    const d = line('dl', '', state);
    for (const [what, n] of now.vitals) {
      const r = line('div', '', d);
      r.style.setProperty('--vital', `${Math.max(0, Math.min(100, n))}%`);
      line('dt', what, r); line('dd', `${Math.round(n)}%`, r).className = n < 25 ? 'low' : '';
    }
    if (now.note) line('p', now.note, state).className = 'tune';
  };
  /** Left and right go along what there is to pick. */
  const side = () => open === 'who' || open === 'together' || open === 'slots';
  const helps = () => { help.replaceChildren(...(started ? (pad ? PADDED : PAUSED) : !pad && side() ? WHO : (pad ? PADS : HELP)[open ? 'page' : 'list']).flatMap(([k, what]) => { const b = document.createElement('kbd'); b.textContent = pad && /^(.|[LR]B)$/.test(k) ? pad(k as Button) : k; return [b, what]; })); };
  const show = (to: Page | null, focus = false) => {
    const was = open; open = to; if (to && started) last = to; helps();
    page.hidden = !to; cover.classList.toggle('reading', to !== null);
    page.dataset.open = to ?? '';
    for (const [p, b] of heads) {
      b.classList.toggle('on', p === to); b.setAttribute('aria-selected', String(p === to));
      b.tabIndex = p === (to ?? last) ? 0 : -1;
    }
    for (const p of Object.keys(PAGES) as Page[]) { $(`#${p}`).hidden = p !== to; const b = buttons.get(p as Item); if (b) { b.classList.toggle('on', p === to); b.setAttribute('aria-expanded', String(p === to)); } }
    const tab = started && to ? heads.get(to) : undefined;
    if (tab) page.setAttribute('role', 'tabpanel'); else page.removeAttribute('role');
    page.setAttribute('aria-labelledby', tab?.id ?? title.id);
    if (!to) { if (focus) (buttons.get(was === 'slots' ? from : was as Item) ?? button('play')).focus(); return; } // the page to choose who you are has no line of its own
    title.textContent = called[to]; page.scrollTop = 0;
    if (started) {
      if (strip.scrollWidth > strip.clientWidth) tab?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      fill.get(to)?.show();
    } else if (focus) (page.querySelector<HTMLElement>(`#${to} [data-first]`) ?? back).focus({ preventScroll: true });
  };
  /** One page back: from who you are to your games, if that is where you came from. */
  const up = () => show(open === 'who' && games ? 'slots' : null, true); let games = false;
  back.addEventListener('click', up);
  // the settings take the keys first while they are asking for one
  const leave = () => { if (started && !sure) return false; if (open && !started) up(); else if (sure) { sure = null; label(); } else return false; return true; };
  const move = (by: number) => { const all = [...go.querySelectorAll('button')]; all[step(all.indexOf(document.activeElement as HTMLButtonElement), by, all.length)].focus({ preventScroll: true }); };
  /** Another setting, or a little more or less of it. */
  const change = (e: Element | null, by: number) => {
    if (e instanceof HTMLInputElement && e.type === 'range') { if (by > 0) e.stepUp(); else e.stepDown(); e.dispatchEvent(new Event('input')); return true; }
    if (e instanceof HTMLSelectElement) { e.selectedIndex = step(e.selectedIndex, by, e.options.length); e.dispatchEvent(new Event('change')); return true; }
    return false;
  };
  /** With the pause menu up: whatever is nearest that way. Up and down stay in the list, the tabs or the page while there is more of it. */
  const go2 = (b: Button) => {
    const all = [...cover.querySelectorAll<HTMLElement>('#tabs button, #go button, #page button, #page input, #page select, #page a')].filter((e) => e.offsetParent && !e.matches(':disabled')), at = document.activeElement as HTMLElement, i = all.includes(at);
    if (!i) { button('play').focus({ preventScroll: true }); return; }
    const part = (e: Element) => (go.contains(e) ? 1 : strip.contains(e) ? 2 : 3), near = (list: HTMLElement[]) => list[nearestTo(at.getBoundingClientRect(), list.map((e) => e.getBoundingClientRect()), b)], flat = b === 'Left' || b === 'Right';
    const to = (flat ? undefined : near(all.filter((e) => part(e) === part(at)))) ?? (part(at) === 2 && b === 'Down' ? all.find((e) => part(e) === 3) : part(at) === 3 && b === 'Up' ? heads.get(last) : flat ? near(all) ?? (b === 'Right' && part(at) === 1 ? all.find((e) => part(e) === 3) : b === 'Left' && part(at) === 3 ? button('play') : undefined) : undefined);
    if (to) { to.focus({ preventScroll: true }); to.scrollIntoView({ block: 'nearest' }); } else if (!flat && page.contains(at)) page.scrollBy(0, b === 'Down' ? 80 : -80);
  };
  window.addEventListener('keydown', (e) => {
    if (cover.classList.contains('gone') || !ready || e.ctrlKey || e.altKey || e.metaKey) return;
    if (writing(e.target)) { if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); (e.target as HTMLElement).blur(); } return; }
    if (e.code === 'Escape') { if (leave()) e.preventDefault(); return; }
    if (started) {
      const to = document.activeElement, way = /^Arrow/.test(e.code) ? (e.code.slice(5) as Button) : null;
      if (e.code === 'KeyQ' || e.code === 'KeyE') { e.preventDefault(); turn(e.code === 'KeyE' ? 1 : -1); return; }
      if (!way) return;
      e.preventDefault(); if ((way === 'Left' || way === 'Right') && change(to, way === 'Right' ? 1 : -1)) return;
      go2(way); return;
    }
    if (side() && /^Arrow(Left|Right)$/.test(e.code)) { e.preventDefault(); const all = [...page.querySelectorAll<HTMLElement>(`#${open} button:enabled`)]; all[step(all.indexOf(document.activeElement as HTMLElement), e.code === 'ArrowRight' ? 1 : -1, all.length)].focus({ preventScroll: true }); return; }
    if (side() && /^Arrow(Up|Down)$/.test(e.code)) { e.preventDefault(); go2(e.code.slice(5) as Button); return; } // from how hard to who you play, and back
    const by = e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0, at = document.activeElement;
    if (!by || (at !== document.body && !go.contains(at))) return; // a slider or a list keeps its arrows
    e.preventDefault(); move(by);
  });
  draw(); show(null);
  return {
    /** The world stands, and only its last drawings are still being built: you can go through the menu already. `hours`: when the save is from, or null. */
    early(hours: number | null) { ready = true; save = hours; draw(); const b = button('play'); b.disabled = false; if (!open) b.focus({ preventScroll: true }); },
    /** You have picked, and it starts by itself as soon as it can. */
    hold() { show(null); const b = button('play'); b.disabled = true; b.textContent = 'Starting soon'; },
    /** You have picked, and the page loads again for it: it says so at once, and there is nothing left to press twice. */
    away(text: string) { show(null); const b = button('play'); go.replaceChildren(b); b.disabled = true; b.textContent = text; saved.textContent = ''; ready = false; },
    /** Your games, to begin one or to go on with one. */
    games(fresh: boolean) { from = fresh ? 'fresh' : 'load'; called.slots = fresh ? 'New game' : 'Load game'; games = true; show('slots', true); },
    /** The game you would go on with is another one now, or there is none (null). */
    left(hours: number | null) { save = hours; draw(); },
    /** The world is loaded. `hours`: when the save is from, or null. `arrived`: you have just come in from another place. */
    ready(hours: number | null, arrived = false) { ready = true; came = arrived; save = hours; draw(); const b = button('play'); b.disabled = false; if (!open) b.focus({ preventScroll: true }); },
    saved(hours: number) { save = hours; },
    /** You went into the world, or came out of it. */
    playing(yes: boolean, look: () => Now) {
      if (yes) { started = true; show(null); cover.classList.add('gone'); return; }
      now = look(); draw(); cover.classList.remove('gone'); show(last); (page.querySelector<HTMLElement>(first || 'none') ?? button('play')).focus({ preventScroll: true }); first = '';
    },
    get started() { return started; }, /** There is a save to go on with. */ get kept() { return save !== null; },
    /** Before a new game: who you play. */
    choose() { show('who'); page.querySelector<HTMLElement>('#who .levels .on')?.focus({ preventScroll: true }); },
    /** The page that is up, or null. */
    get at() { return open; },
    /** Over to this one, with the menu up. */
    turn(p: Page) { sure = null; label(); show(p); heads.get(p)?.focus({ preventScroll: true }); },
    /** What draws a tab. */
    fill(p: Page, f: Filler) { fill.set(p, f); },
    /** The tab to open next time, and what in it to have picked. */
    want(p: Page, at = '') { last = p; first = at; },
    /** The right stick (px). */
    stick(x: number, y: number) { const f = started ? fill.get(last) : null; if (f?.stick) f.stick(x, y); else page.scrollBy(0, y); },
    /** A controller is in hand, and what its buttons are called. Null: mouse and keyboard. */
    hands(names: ((b: Button) => string) | null) { pad = names; cover.classList.toggle('pad', !!names); helps(); },
    /** A button on it, with the menu up. */
    button(b: Button) {
      if (!ready) return;
      const at = document.activeElement, by = b === 'Down' || b === 'Right' ? 1 : -1;
      if (b === 'B') { if (!leave() && started) on.play(); return; }
      if (b === 'Menu') { if (started) on.play(); return; }
      if (started) {
        if (b === 'LB' || b === 'RB') turn(b === 'RB' ? 1 : -1);
        else if (b === 'R3') fill.get(last)?.home?.();
        else if (b === 'LT' || b === 'RT') fill.get(last)?.zoom?.(b === 'RT' ? 1.4 : 1 / 1.4);
        else if (b === 'A') { if (at instanceof HTMLElement && cover.contains(at) && !change(at instanceof HTMLSelectElement ? at : null, 1)) at.click(); }
        else if (/^(Up|Down|Left|Right)$/.test(b) && !((b === 'Left' || b === 'Right') && change(at, by))) go2(b);
        return;
      }
      if (!open) { if (b === 'Up' || b === 'Down') move(by); else if (b === 'A') { if (at instanceof HTMLButtonElement && go.contains(at)) at.click(); else button('play').focus({ preventScroll: true }); } return; }
      if (b === 'A') { if (at instanceof HTMLElement && page.contains(at) && !change(at instanceof HTMLSelectElement ? at : null, 1)) at.click(); return; }
      if (!/^(Up|Down|Left|Right)$/.test(b) || ((b === 'Left' || b === 'Right') && change(at, by))) return;
      const all = [...page.querySelectorAll<HTMLElement>('button, input, select, a')].filter((e) => e.offsetParent), box = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return e === back ? { left: r.left, right: r.right, top: -1e5, bottom: -1e5 + 20 } : r; }; // the top line stays put while the rest goes by under it
      const i = at instanceof HTMLElement && page.contains(at) ? nearestTo(box(at), all.map(box), b) : 0, to = all[i];
      if (to) { to.focus({ preventScroll: true }); if (to === back) page.scrollTop = 0; else to.scrollIntoView({ block: 'center' }); } else if (b === 'Up' || b === 'Down') page.scrollBy(0, by * 80);
    },
  };
}
