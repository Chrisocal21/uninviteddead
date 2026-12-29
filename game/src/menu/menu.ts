/** The home menu and the pause menu, in the look of the HUD. What they offer is worked out in `rules.ts`. */
import { PAGES, entries, isPage, saveLine, step, when, type Entry, type Item, type Page } from './rules';
import { nearestTo, type Button } from '../player/pad';

const HELP = { list: [['Up', ''], ['Down', 'Move'], ['Enter', 'Select']], page: [['Esc', 'Back']] }, PADS = { list: [['D-pad', 'Move'], ['A', 'Select']], page: [['D-pad', 'Move and change'], ['A', 'Select'], ['B', 'Back']] };
/** How things stand, asked for each time the menu opens. */
export type Now = { hours: number; title: string; more: string; vitals: [string, number][]; /** About the graphics, or ''. */ note: string };

export function createMenu(cover: HTMLElement, on: { play(): void; fresh(): void; quit(): void }) {
  const $ = <T extends HTMLElement = HTMLElement>(q: string) => cover.querySelector<T>(q)!;
  const go = $('#go'), page = $('#page'), title = $('#page h2'), back = $<HTMLButtonElement>('#back'), saved = $('#saved'), help = $('#help'), state = $('#state'), name = $('h1 span');
  const buttons = new Map<Item, HTMLButtonElement>([['play', $<HTMLButtonElement>('#walk')]]);
  let started = false, open: Page | null = null, sure: Item | null = null, save: number | null = null, now: Now | null = null, list: Entry[] = [], ready = false, pad: ((b: Button) => string) | null = null;

  const label = () => { for (const e of list) { const b = buttons.get(e.id)!; b.textContent = sure === e.id ? e.sure! : e.label; b.classList.toggle('sure', sure === e.id); } };
  const press = (e: Entry) => {
    if (e.sure && sure !== e.id) { sure = e.id; label(); return; }
    sure = null; label();
    if (isPage(e.id)) show(e.id, true);
    else if (e.id === 'play') on.play(); else if (e.id === 'fresh') on.fresh(); else on.quit();
  };
  const button = (id: Item) => {
    let b = buttons.get(id);
    if (!b) { b = document.createElement('button'); b.type = 'button'; buttons.set(id, b); }
    const it = b; it.onpointermove = () => { if (!it.disabled && document.activeElement !== it && !open) it.focus({ preventScroll: true }); }; // one thing lit at a time, by mouse or by key
    return b;
  };
  const line = (tag: string, text: string, into: HTMLElement) => { const e = document.createElement(tag); e.textContent = text; into.append(e); return e; };
  const draw = () => {
    list = entries({ started, saved: save !== null }); sure = null;
    go.replaceChildren(...list.map((e) => { const b = button(e.id); b.onclick = () => press(e); b.onblur = () => { if (sure === e.id) { sure = null; label(); } }; if (isPage(e.id)) b.setAttribute('aria-controls', 'page'); return b; }));
    label();
    cover.classList.toggle('paused', started);
    name.textContent = started ? 'Paused' : ''; // the name itself is a picture
    saved.textContent = ready ? saveLine({ started, hours: save, now: now?.hours ?? 0 }) : '';
    state.hidden = !started || !now;
    state.replaceChildren();
    if (!started || !now) return;
    line('p', when(now.hours), state).className = 'when';
    if (now.title) { const p = line('p', '', state); p.className = 'aim'; line('b', now.title, p); line('span', now.more, p); }
    const d = line('dl', '', state);
    for (const [what, n] of now.vitals) { const r = line('div', '', d); line('dt', what, r); line('dd', `${Math.round(n)}%`, r).className = n < 25 ? 'low' : ''; }
    if (now.note) line('p', now.note, state).className = 'tune';
  };
  const helps = () => { help.replaceChildren(...(pad ? PADS : HELP)[open ? 'page' : 'list'].flatMap(([k, what]) => { const b = document.createElement('kbd'); b.textContent = pad && k.length === 1 ? pad(k as Button) : k; return [b, what]; })); };
  const show = (to: Page | null, focus = false) => {
    const was = open; open = to; helps();
    page.hidden = !to; cover.classList.toggle('reading', to !== null);
    for (const p of Object.keys(PAGES) as Page[]) { $(`#${p}`).hidden = p !== to; const b = buttons.get(p); if (b) { b.classList.toggle('on', p === to); b.setAttribute('aria-expanded', String(p === to)); } }
    if (to) { title.textContent = PAGES[to]; page.scrollTop = 0; if (focus) back.focus({ preventScroll: true }); } else if (focus) buttons.get(was ?? 'play')?.focus();
  };
  back.addEventListener('click', () => show(null, true));
  // the settings take the keys first while they are asking for one
  const leave = () => { if (open) show(null, true); else if (sure) { sure = null; label(); } else return false; return true; };
  const move = (by: number) => { const all = [...go.querySelectorAll('button')]; all[step(all.indexOf(document.activeElement as HTMLButtonElement), by, all.length)].focus({ preventScroll: true }); };
  /** Another setting, or a little more or less of it. */
  const change = (e: Element | null, by: number) => {
    if (e instanceof HTMLInputElement && e.type === 'range') { if (by > 0) e.stepUp(); else e.stepDown(); e.dispatchEvent(new Event('input')); return true; }
    if (e instanceof HTMLSelectElement) { e.selectedIndex = step(e.selectedIndex, by, e.options.length); e.dispatchEvent(new Event('change')); return true; }
    return false;
  };
  window.addEventListener('keydown', (e) => {
    if (cover.classList.contains('gone') || !ready || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.code === 'Escape') { if (leave()) e.preventDefault(); return; }
    const by = e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0, at = document.activeElement;
    if (!by || (at !== document.body && !go.contains(at))) return; // a slider or a list keeps its arrows
    e.preventDefault(); move(by);
  });
  draw(); show(null);
  return {
    /** The world is loaded. `hours`: when the save is from, or null. */
    ready(hours: number | null) { ready = true; save = hours; draw(); const b = button('play'); b.disabled = false; b.focus({ preventScroll: true }); },
    saved(hours: number) { save = hours; },
    /** You went into the world, or came out of it. */
    playing(yes: boolean, look: () => Now) {
      if (yes) { started = true; show(null); cover.classList.add('gone'); return; }
      now = look(); draw(); cover.classList.remove('gone'); button('play').focus({ preventScroll: true });
    },
    get started() { return started; },
    /** A controller is in hand, and what its buttons are called. Null: mouse and keyboard. */
    hands(names: ((b: Button) => string) | null) { pad = names; cover.classList.toggle('pad', !!names); helps(); },
    /** A button on it, with the menu up. */
    button(b: Button) {
      if (!ready) return;
      const at = document.activeElement, by = b === 'Down' || b === 'Right' ? 1 : -1;
      if (b === 'B') { if (!leave() && started) on.play(); return; }
      if (b === 'Menu') { if (started) on.play(); return; }
      if (!open) { if (b === 'Up' || b === 'Down') move(by); else if (b === 'A') { if (at instanceof HTMLButtonElement && go.contains(at)) at.click(); else button('play').focus({ preventScroll: true }); } return; }
      if (b === 'A') { if (at instanceof HTMLElement && page.contains(at) && !change(at instanceof HTMLSelectElement ? at : null, 1)) at.click(); return; }
      if (!/^(Up|Down|Left|Right)$/.test(b) || ((b === 'Left' || b === 'Right') && change(at, by))) return;
      const all = [...page.querySelectorAll<HTMLElement>('button, input, select, a')].filter((e) => e.offsetParent), box = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return e === back ? { left: r.left, right: r.right, top: -1e5, bottom: -1e5 + 20 } : r; }; // the top line stays put while the rest goes by under it
      const i = at instanceof HTMLElement && page.contains(at) ? nearestTo(box(at), all.map(box), b) : 0, to = all[i];
      if (to) { to.focus({ preventScroll: true }); if (to === back) page.scrollTop = 0; else to.scrollIntoView({ block: 'center' }); } else if (b === 'Up' || b === 'Down') page.scrollBy(0, by * 80);
    },
  };
}
