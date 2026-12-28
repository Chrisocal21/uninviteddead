/** The settings on the front page: every key, how a few of them work, and how fast the mouse turns you. Kept in this browser. */
import { remember, stored } from '../land';
import { ACTIONS, ALL, nameOf, rebind, refused, restore, standard, type Action, type Binds } from './keys';

const KEYS = 'uninvited-dead:keys', WAYS = 'uninvited-dead:controls';
export type Ways = { mouse: number; aimMouse: number; crouch: 'press' | 'hold'; aim: 'press' | 'hold'; lean: 'press' | 'hold' };
const USUAL: Ways = { mouse: 1, aimMouse: 0.7, crouch: 'press', aim: 'hold', lean: 'hold' };

export function createSettings(root: HTMLElement, list: HTMLElement) {
  const saved = stored<Partial<Ways>>(WAYS, {}), num = (v: unknown, usual: number) => (typeof v === 'number' && v >= 0.1 && v <= 3 ? v : usual), way = (v: unknown, usual: 'press' | 'hold') => (v === 'press' || v === 'hold' ? v : usual);
  const s = { binds: restore(stored<unknown>(KEYS, null)), ways: { mouse: num(saved.mouse, 1), aimMouse: num(saved.aimMouse, 0.7), crouch: way(saved.crouch, 'press'), aim: way(saved.aim, 'hold'), lean: way(saved.lean, 'hold') } as Ways };
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', into?: HTMLElement) => { const e = document.createElement(tag); e.textContent = text; into?.append(e); return e; };
  let asking: { action: Action; slot: 0 | 1; button: HTMLButtonElement } | null = null;

  const top = make('div', '', root); top.className = 'ways';
  const fields: (() => void)[] = [];
  for (const [key, label] of [['mouse', 'Mouse speed'], ['aimMouse', 'Mouse speed while aiming']] as const) {
    const l = make('label', label, top), i = make('input', '', l), out = make('output', '', l);
    i.type = 'range'; i.min = '0.1'; i.max = '3'; i.step = '0.05';
    const show = () => { i.value = String(s.ways[key]); out.textContent = `${Math.round(s.ways[key] * 100)}%`; };
    i.addEventListener('input', () => { s.ways[key] = Number(i.value); show(); remember(WAYS, s.ways); });
    fields.push(show);
  }
  for (const [key, label] of [['crouch', 'Crouch'], ['aim', 'Aim'], ['lean', 'Lean']] as const) {
    const l = make('label', label, top), pick = make('select', '', l);
    for (const [v, t] of [['hold', 'Hold the key'], ['press', 'Press once']]) { const o = make('option', t, pick); o.value = v; }
    pick.addEventListener('change', () => { s.ways[key] = pick.value as 'press' | 'hold'; remember(WAYS, s.ways); });
    fields.push(() => { pick.value = s.ways[key]; });
  }
  make('p', 'Click a key to change it, then press the new one. Backspace clears it, Esc leaves it as it was.', root);
  const table = make('div', '', root), note = make('p', '', root), reset = make('button', 'Put everything back', root);
  table.className = 'keys'; note.className = 'note'; note.setAttribute('role', 'status'); reset.type = 'button';
  const buttons = new Map<string, HTMLButtonElement>();
  for (const a of ALL) {
    make('span', ACTIONS[a][0], table);
    for (const slot of [0, 1] as const) {
      const b = make('button', '', table); b.type = 'button'; buttons.set(a + slot, b);
      b.addEventListener('click', () => { if (performance.now() - ended < 250) return; stop(); asking = { action: a, slot, button: b }; b.textContent = 'Press a key'; b.classList.add('asking'); note.textContent = ''; });
    }
  }
  let ended = -1e9; // the click that was just taken as a key must not ask again
  const show = () => {
    for (const a of ALL) for (const slot of [0, 1] as const) { const b = buttons.get(a + slot)!, c = s.binds[a][slot]; b.textContent = c ? nameOf(c) : 'None'; b.classList.remove('asking'); b.classList.toggle('none', !c); b.setAttribute('aria-label', `${ACTIONS[a][0]}, ${slot ? 'second' : 'first'} key: ${c ? nameOf(c) : 'none'}`); }
    for (const f of fields) f();
    const first = (a: Action) => nameOf(s.binds[a].find(Boolean) ?? '') || 'None';
    // the short list on the front page; everything is in the settings
    const rows: [string, string][] = [[(['forward', 'left', 'back', 'right'] as const).map(first).join(' '), 'walk'], ...(['run', 'jump', 'crouch', 'crawl', 'fire', 'aim', 'bash', 'reload'] as const).map((a): [string, string] => [first(a), ACTIONS[a][0].toLowerCase()]), [`${first('leanLeft')} and ${first('leanRight')}`, 'lean'], [`${first('pistol')} ${first('shotgun')} ${first('melee')}`, 'pistol, shotgun, knife or hatchet'], ...(['search', 'heal', 'pack', 'make', 'double', 'travel', 'later', 'fly'] as const).map((a): [string, string] => [first(a), ACTIONS[a][0].toLowerCase()])];
    list.replaceChildren(...rows.map(([k, what]) => { const d = make('div'); make('dt', k, d); make('dd', what, d); return d; }));
  };
  const stop = () => { asking = null; show(); };
  const take = (code: string) => {
    if (!asking) return;
    const { action, slot } = asking, no = code && refused(code);
    if (code === 'Escape') { stop(); return; }
    if (no) { note.textContent = no; return; }
    const r = rebind(s.binds, action, slot, code);
    s.binds = r.binds; remember(KEYS, s.binds); stop(); ended = performance.now();
    note.textContent = r.taken ? `${nameOf(code)} was "${ACTIONS[r.taken][0]}". ${s.binds[r.taken].some(Boolean) ? 'That still has its other key.' : 'That has no key now.'}` : '';
  };
  const eat = (e: Event) => { e.preventDefault(); e.stopImmediatePropagation(); };
  window.addEventListener('keydown', (e) => { if (asking) { eat(e); take(e.code === 'Backspace' ? '' : e.code); } }, true);
  window.addEventListener('mousedown', (e) => { if (asking) { eat(e); take(`Mouse${e.button}`); } }, true);
  window.addEventListener('contextmenu', (e) => { if (asking || performance.now() - ended < 500) e.preventDefault(); }, true);
  window.addEventListener('wheel', (e) => { if (asking && e.deltaY) { eat(e); take(e.deltaY > 0 ? 'WheelDown' : 'WheelUp'); } }, { capture: true, passive: false });
  reset.addEventListener('click', () => { s.binds = standard(); s.ways = { ...USUAL }; remember(KEYS, s.binds); remember(WAYS, s.ways); note.textContent = 'Everything is back to how it came.'; show(); });
  show();
  return s as { readonly binds: Binds; readonly ways: Ways };
}
