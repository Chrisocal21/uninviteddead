/** The build menu: every piece, what it is made of, its paint and what the room sees of it. The world goes on behind it, and the mouse stays with the game: this draws its own pointer, so a stick can move it too. */
import type { Object3D } from 'three/webgpu';
import type { ItemId } from '../loot/loot';
import { KINDS, NAMES, costOf, isRoof, isWall, lined, painted, skinsOf, type Kind } from './pieces';
import { LININGS, PAINTS } from './skins';
import type { Studio } from './studio';
import { STUFF, WHERE, lines, wordFor, type Cost, type Stuff } from './stuff';

export type Pick = { kind: Kind; mat: number; paint: number; lining: number };
/** In the order they stand in the menu. */
const ORDER: readonly Kind[] = ['foundation', 'floor', 'stairs', 'steps', 'wall', 'half', 'window', 'wide', 'door', 'arch', 'post', 'rail', 'slope', 'ridge'];
const ABOUT: Record<Kind, string> = {
  foundation: 'Everything stands on this. It levels out a slope.', wall: 'Stands on the edge of a floor, or on another wall.', window: 'Light, and a way to look out. The dead climb in once the glass is gone.', door: 'Your way in. Shut it behind you.',
  floor: 'Lies on walls or posts, and goes on past them.', stairs: 'Up one storey. Leave the square over it open.', slope: 'Keeps the rain off. It lies on walls and leans against the next one.', ridge: 'The top of a roof, sloping both ways.',
  arch: 'A wide way through, with no door. The dead walk in too.', wide: 'Twice the light of a window, and twice the glass to break.', half: 'Shoot over it from cover. The dead climb it, which takes them a while.', rail: 'Stops you walking off the edge. Shots go through it.', post: 'Holds up a floor or a roof with no wall under it. Good for a porch.', steps: 'From the edge of a foundation down to the ground.',
};
/** How to take a picture of one: from the outside, or of the side the room sees. */
export type Sitter = { piece(p: Pick, inside: boolean): Object3D; swatch(of: 'wall' | 'roof' | 'floor' | 'beam' | 'lining', mat: number): Object3D };
export const groupOf = (k: Kind) => (isWall(k) || k === 'half' ? 'wall' : isRoof(k) ? 'roof' : k === 'rail' || k === 'post' ? 'beam' : 'floor');
export const pieceKey = (p: Pick, inside = false) => [p.kind, p.mat, painted(p.kind) ? p.paint : 0, inside && lined(p.kind) ? `in${p.lining}` : ''].join(':');
export type CatalogueNow = { plan: Pick; /** What you last chose for each kind of piece. */ made(kind: Kind): Pick; /** What it takes to learn it, or null. */ lock(kind: Kind, mat: number): string | null; paintLock: string | null; have: Record<Stuff, number>; free: boolean; /** What you lack to build at all. */ note: string; keys: { pick: string; shut: string; scroll: string } };
/** How much one takes, in parts of six. */
const bars = (tough: number) => Math.max(1, Math.min(6, Math.round(tough * 2.6 - 0.6)));

export function createCatalogue(root: HTMLElement, o: { now(): CatalogueNow; pick(p: Pick): void; /** A small sound: the pointer is on another one. */ tick(): void; studio: Studio; sit: Sitter; /** The CSS that shows this item, once there are pictures of them. */ icon(id: ItemId): string | null }) {
  let on = false, over: Element | null = null, x = 0, y = 0;
  const make = <T extends keyof HTMLElementTagNameMap>(tag: T, into: HTMLElement, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; into.append(e); return e; };
  const button = (into: HTMLElement, cls: string, data: Record<string, string | number>) => { const b = make('button', into, '', cls); b.type = 'button'; b.tabIndex = -1; for (const [k, v] of Object.entries(data)) b.dataset[k] = String(v); return b; };
  const pointer = document.createElement('i'); pointer.className = 'pointer';
  const picture = (into: HTMLElement, p: Pick, inside = false, big = false) => { const c = make('canvas', into); o.studio.show(c, { key: pieceKey(p, inside), make: () => o.sit.piece(p, inside) }, big); return c; };
  const swatch = (into: HTMLElement, of: Parameters<Sitter['swatch']>[0], mat: number) => o.studio.show(make('canvas', into), { key: `${of} ${mat}`, flat: true, make: () => o.sit.swatch(of, mat) });
  /** What the right hand side says about it. `inside`: it shows the side the room sees. */
  const tell = (p: Pick, now: CatalogueNow, inside = false) => {
    const side = root.querySelector<HTMLElement>('aside'); if (!side) return; side.replaceChildren();
    const no = now.lock(p.kind, p.mat), skin = skinsOf(p.kind)[p.mat]; picture(side, p, inside, true).className = 'big';
    make('h3', side, NAMES[p.kind]); make('p', side, [skin.name, painted(p.kind) && p.paint ? `${PAINTS[p.paint].name.toLowerCase()} paint` : '', lined(p.kind) && p.lining ? `${LININGS[p.lining].name.toLowerCase()} inside` : ''].filter(Boolean).join(', '), 'made'); make('p', side, ABOUT[p.kind]);
    const hold = make('p', side, 'Strength', 'hold'); for (let i = 0; i < 6; i++) make('i', hold, '', i < bars(skin.tough) ? 'full' : '');
    if (no) make('p', side, no, 'learn'); else if (now.free) make('p', side, 'Free, for testing', 'made');
    else for (const [s, n] of lines(costOf(p.kind, p.mat))) { const r = make('p', side, '', `cost${now.have[s] < n ? ' short' : ''}`), i = make('i', r), css = o.icon(s); if (css) i.style.background = css; make('b', r, String(n)); make('span', r, wordFor(s, n)); make('em', r, `you have ${now.have[s]}`); }
    const first = no || now.free ? undefined : lines(costOf(p.kind, p.mat)).find(([s, n]) => now.have[s] < n); if (first) make('p', side, `${wordFor(first[0], 2).replace(/^./, (c) => c.toUpperCase())}: ${WHERE[first[0]].replace(/^./, (c) => c.toLowerCase())}.`, 'where');
    if (!no) { const b = button(side, 'go', { go: 1 }); b.textContent = 'Build it'; }
  };
  const say = (what: string, text: string, no = false) => { const e = root.querySelector<HTMLElement>(`[data-say="${what}"]`); if (e) { e.textContent = text; e.className = no ? 'learn' : ''; } };
  const show = () => {
    const now = o.now(), { plan } = now; root.replaceChildren(); over = null;
    const head = make('header', root); make('h2', head, 'Build'); if (now.note) make('p', head, now.note, 'learn');
    const stock = make('ul', head); for (const s of STUFF) { const li = make('li', stock, String(now.have[s]), now.have[s] ? '' : 'none'), i = document.createElement('i'), css = o.icon(s); if (css) i.style.background = css; li.title = wordFor(s, 2); li.prepend(i); }
    const goods = make('div', root, '', 'goods'), stuff = make('div', root, '', 'stuff'), title = (text: string, what: string, name: string, no: string | null = null) => { const h = make('h3', stuff, text), s = make('small', h, name); s.dataset.say = what; if (no) make('em', h, no, 'learn'); };
    for (const kind of ORDER) { const p = kind === plan.kind ? plan : now.made(kind), no = now.lock(kind, p.mat), b = button(goods, `tile${kind === plan.kind ? ' on' : ''}${no ? ' locked' : ''}`, { kind }); picture(b, p); make('span', b, NAMES[kind]); }
    const of = groupOf(plan.kind), all = skinsOf(plan.kind); title('Made of', 'mat', all[plan.mat].name);
    const mats = make('div', stuff, '', 'mats'); all.forEach((_, mat) => { const no = now.lock(plan.kind, mat); swatch(button(mats, `${mat === plan.mat ? 'on' : ''}${no ? ' locked' : ''}`, { mat }), of, mat); });
    if (painted(plan.kind)) { title('Paint', 'paint', PAINTS[plan.paint].name, now.paintLock); const row = make('div', stuff, '', `paints${now.paintLock ? ' shut' : ''}`); PAINTS.forEach((q, i) => { const b = button(row, `${i === plan.paint ? 'on' : ''}${i && now.paintLock ? ' locked' : ''}`, { paint: i }); if (q.tint) b.style.background = `rgb(${q.tint.map((t) => Math.round(255 * Math.min(1, t) ** 0.6)).join()})`; else b.classList.add('bare'); }); }
    if (lined(plan.kind)) { title('Inside', 'lining', LININGS[plan.lining].name, now.paintLock); const row = make('div', stuff, '', `mats${now.paintLock ? ' shut' : ''}`); LININGS.forEach((q, i) => { const b = button(row, `${i === plan.lining ? 'on' : ''}${i && now.paintLock ? ' locked' : ''}`, { lining: i }); if (q.look) swatch(b, 'lining', i); else swatch(b, of, plan.mat); }); }
    make('aside', root); const foot = make('footer', root); for (const [k, t] of [[now.keys.pick, 'choose. Twice on a piece: build it'], ['1 to 9', 'pick a piece without this menu'], [now.keys.shut, 'build']]) { const e = make('span', foot, t); e.prepend(Object.assign(document.createElement('b'), { textContent: k })); }
    root.append(pointer); tell(plan, now); move(0, 0);
  };
  const under = () => { const e = document.elementFromPoint(x, y)?.closest('button') ?? null; return e && root.contains(e) ? e : null; };
  /** What it would be if you clicked there, and which side of it to look at. */
  const meant = (d: DOMStringMap, now: CatalogueNow): [Pick, boolean] => (d.kind ? [d.kind === now.plan.kind ? now.plan : now.made(d.kind as Kind), false] : [{ ...now.plan, ...(d.mat ? { mat: Number(d.mat) } : d.paint ? { paint: Number(d.paint) } : d.lining ? { lining: Number(d.lining) } : {}) }, !!d.lining]);
  const move = (dx: number, dy: number) => {
    const r = root.getBoundingClientRect(); x = Math.max(r.left + 4, Math.min(r.right - 4, x + dx)); y = Math.max(r.top + 4, Math.min(r.bottom - 4, y + dy)); pointer.style.transform = `translate(${x - r.left}px, ${y - r.top}px)`;
    const e = under(); if (e === over) return; over?.classList.remove('over'); over = e; e?.classList.add('over'); if (!e || e.dataset.go) return; o.tick();
    const now = o.now(), [p, inside] = meant(e.dataset, now), no = e.dataset.mat ? now.lock(p.kind, p.mat) : null; tell(p, now, inside);
    say('mat', `${skinsOf(now.plan.kind)[e.dataset.mat ? p.mat : now.plan.mat].name}${no ? `. ${no}` : ''}`, !!no); if (!e.dataset.kind) { say('paint', PAINTS[p.paint].name); say('lining', LININGS[p.lining].name); }
  };
  const refuse = (e: Element) => { e.classList.remove('no'); void (e as HTMLElement).offsetWidth; e.classList.add('no'); };
  return {
    get on() { return on; }, picture,
    open() { on = true; root.hidden = false; show(); const b = (root.querySelector('.goods .on') ?? root).getBoundingClientRect(); x = b.x + b.width / 2; y = b.y + b.height / 2; move(0, 0); },
    close() { on = false; root.hidden = true; root.replaceChildren(); over = null; },
    move,
    /** The next piece, material or paint: whichever the pointer is on. */
    scroll(way: number) { const now = o.now(), { plan } = now, e = under(), d = e?.dataset ?? {}, next = (n: number, at: number, ok: (i: number) => boolean) => { for (let k = 1; k < n; k++) { const i = (at + way * k + n * k) % n; if (ok(i)) return i; } return at; };
      if (d.paint) o.pick({ ...plan, paint: next(PAINTS.length, plan.paint, (i) => !i || !now.paintLock) }); else if (d.lining) o.pick({ ...plan, lining: next(LININGS.length, plan.lining, (i) => !i || !now.paintLock) }); else if (d.kind) o.pick(now.made(ORDER[next(ORDER.length, ORDER.indexOf(plan.kind), (i) => !now.lock(ORDER[i], now.made(ORDER[i]).mat))])); else o.pick({ ...plan, mat: next(skinsOf(plan.kind).length, plan.mat, (i) => !now.lock(plan.kind, i)) }); show(); },
    /** Takes what the pointer is on. True: done, on to building. */
    click(): boolean {
      const e = under(); if (!e) return false; const { dataset: d } = e, now = o.now(); if (d.go) { this.close(); return true; }
      const [p] = meant(d, now); if (now.lock(p.kind, p.mat) || (now.paintLock && (Number(d.paint) > 0 || Number(d.lining) > 0))) { refuse(e); return false; }
      if (d.kind && d.kind === now.plan.kind) { this.close(); return true; }
      o.pick(p); show(); return false;
    },
  };
}
/** What the first pictures are of: every piece as it comes, and every material. */
export const firstShots = (sit: Sitter, made: (k: Kind) => Pick) => [
  ...KINDS.map((k) => { const p = made(k); return { key: pieceKey(p), make: () => sit.piece(p, false) }; }),
  ...([['wall', 'wall'], ['roof', 'slope'], ['floor', 'floor'], ['beam', 'post']] as const).flatMap(([of, k]) => skinsOf(k).map((_, mat) => ({ key: `${of} ${mat}`, flat: true, make: () => sit.swatch(of, mat) }))), ...LININGS.flatMap((q, mat) => (q.look ? [{ key: `lining ${mat}`, flat: true, make: () => sit.swatch('lining', mat) }] : [])),
];
/** Which pieces share a number key: the same key again goes on to the next of them. */
export const SLOTS: readonly (readonly Kind[])[] = [['foundation'], ['wall', 'half'], ['window', 'wide'], ['door', 'arch'], ['floor'], ['stairs', 'steps'], ['slope'], ['ridge'], ['post', 'rail']];
export const slotOf = (k: Kind) => SLOTS.findIndex((s) => s.includes(k));
/** What costs nothing to look at but takes some to put up: said in one line. */
export const priceOf = (c: Cost, have: Cost, free: boolean) => (free ? [] : lines(c).map(([s, n]) => ({ text: `${n} ${wordFor(s, n)}`, short: (have[s] ?? 0) < n })));
