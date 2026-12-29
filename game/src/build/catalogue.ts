/** The build menu: an old lumberyard catalogue. The world goes on behind it, and the mouse stays with the game: this draws its own pointer, so a stick can move it too. */
import type { Sheet } from '../hud/thumbs';
import { COSTS, KINDS, NAMES, isDeck, isRoof, isWall, painted, skinsOf, type Kind } from './pieces';
import { PAINTS } from './skins';

export type Pick = { kind: Kind; mat: number; paint: number };
export const pickKey = (kind: Kind, mat: number) => `${kind}:${mat}`;
const PAGES: [string, (k: Kind) => boolean][] = [['Everything', () => true], ['Floors', isDeck], ['Walls', (k) => k === 'wall'], ['Windows and doors', (k) => k === 'window' || k === 'door'], ['Stairs', (k) => k === 'stairs'], ['Roofs', isRoof]];
const ABOUT: Record<Kind, string> = {
  foundation: 'Everything stands on this. It levels out a slope.', wall: 'Stands on the edge of a floor, or on another wall.', window: 'Light, and a way to look out. The dead can climb in once the glass is gone.', door: 'Your way in. Shut it behind you.',
  floor: 'Lies on walls, and goes on past them.', stairs: 'Up one storey. Leave the square over it open.', slope: 'Keeps the rain off. It lies on walls and leans against the next one.', ridge: 'The top of a roof, sloping both ways.',
};
export type CatalogueNow = { plan: Pick; recent: Pick[]; /** What it takes to learn it, or null. */ lock(kind: Kind, mat: number): string | null; paintLock: string | null; have: { plank: number; nails: number }; free: boolean; /** What you lack to build at all. */ note: string; keys: { pick: string; shut: string; scroll: string } };

export function createCatalogue(root: HTMLElement, o: { now(): CatalogueNow; pick(p: Pick): void; /** A small sound: the pointer is on another one. */ tick(): void }) {
  let on = false, page = 0, pics: Sheet<string> | null = null, over: Element | null = null, x = 0, y = 0;
  const make = <T extends keyof HTMLElementTagNameMap>(tag: T, into: HTMLElement, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; into.append(e); return e; };
  const pointer = document.createElement('i'); pointer.className = 'pointer';
  const picture = (e: HTMLElement, p: Pick) => { const css = pics?.get(pickKey(p.kind, p.mat)); if (css) e.style.background = css; };
  const tile = (into: HTMLElement, p: Pick, now: CatalogueNow) => {
    const no = now.lock(p.kind, p.mat), b = make('button', into, '', `tile${no ? ' locked' : ''}${p.kind === now.plan.kind && p.mat === now.plan.mat ? ' on' : ''}`); b.type = 'button'; b.tabIndex = -1; b.dataset.kind = p.kind; b.dataset.mat = String(p.mat);
    picture(make('i', b), p); make('span', b, skinsOf(p.kind)[p.mat].name);
  };
  const tell = (p: Pick, now: CatalogueNow) => {
    const side = root.querySelector<HTMLElement>('aside'); if (!side) return; side.replaceChildren();
    const no = now.lock(p.kind, p.mat), c = COSTS[p.kind], big = make('i', side, '', `big${no ? ' locked' : ''}`); picture(big, p);
    make('h3', side, NAMES[p.kind]); make('p', side, skinsOf(p.kind)[p.mat].name, 'made'); make('p', side, ABOUT[p.kind]);
    if (no) make('p', side, no, 'learn');
    else if (now.free) make('p', side, 'Free, for testing', 'cost');
    else for (const [n, have, what] of [[c.plank, now.have.plank, 'planks'], [c.nails, now.have.nails, 'nails']] as const) { const r = make('p', side, '', `cost${have < n ? ' short' : ''}`); make('b', r, String(n)); make('span', r, what); make('em', r, `you have ${have}`); }
    if (painted(p.kind)) {
      make('h4', side, 'Paint'); const row = make('div', side, '', 'paints'); if (now.paintLock) { make('p', side, now.paintLock, 'learn'); return; }
      PAINTS.forEach((q, i) => { const b = make('button', row, '', i === now.plan.paint ? 'on' : ''); b.type = 'button'; b.tabIndex = -1; b.title = q.name; b.dataset.paint = String(i); b.style.background = q.tint ? `rgb(${q.tint.map((t) => Math.round(255 * Math.min(1, t))).join()})` : 'repeating-linear-gradient(135deg, #b9a47c 0 5px, #a8926a 5px 10px)'; });
      make('p', side, PAINTS[now.plan.paint].name, 'made');
    }
  };
  const show = () => {
    const now = o.now(), top = root.querySelector('.goods')?.scrollTop ?? 0; root.replaceChildren(); over = null;
    const head = make('header', root); make('h2', head, 'Lumber and building supply'); make('p', head, now.note || 'Pick a piece, then put it where you look', now.note ? 'learn' : '');
    const nav = make('nav', root); PAGES.forEach(([name], i) => { const b = make('button', nav, name, i === page ? 'on' : ''); b.type = 'button'; b.tabIndex = -1; b.dataset.page = String(i); });
    const goods = make('div', root, '', 'goods');
    if (!page && now.recent.length) { make('h3', goods, 'You used these last'); const row = make('div', goods, '', 'row'); for (const p of now.recent) tile(row, p, now); }
    for (const kind of KINDS.filter(PAGES[page][1])) {
      const all = skinsOf(kind).map((_, mat) => mat), known = all.filter((m) => !now.lock(kind, m)).length, h = make('h3', goods, NAMES[kind]); make('small', h, `${known} of ${all.length}`);
      const row = make('div', goods, '', 'row'); for (const mat of [...all.filter((m) => !now.lock(kind, m)), ...all.filter((m) => now.lock(kind, m))]) tile(row, { kind, mat, paint: isWall(kind) ? now.plan.paint : 0 }, now);
    }
    make('aside', root); const foot = make('footer', root); for (const [k, t] of [[now.keys.pick, 'pick it'], [now.keys.scroll, 'turn the page'], [now.keys.shut, 'put the book away']]) { const e = make('span', foot, t); e.prepend(Object.assign(document.createElement('b'), { textContent: k })); }
    root.append(pointer); goods.scrollTop = top; tell(now.plan, now); move(0, 0);
  };
  const under = () => { const e = document.elementFromPoint(x, y)?.closest('button') ?? null; return e && root.contains(e) ? e : null; };
  const move = (dx: number, dy: number) => {
    const r = root.getBoundingClientRect(); x = Math.max(r.left + 4, Math.min(r.right - 4, x + dx)); y = Math.max(r.top + 4, Math.min(r.bottom - 4, y + dy)); pointer.style.transform = `translate(${x - r.left}px, ${y - r.top}px)`;
    const e = under(); if (e === over) return; over?.classList.remove('over'); over = e; e?.classList.add('over'); if (!e) return; o.tick();
    const now = o.now(); if (e.dataset.kind) tell({ kind: e.dataset.kind as Kind, mat: Number(e.dataset.mat), paint: now.plan.paint }, now);
  };
  return {
    get on() { return on; }, /** The pictures are ready. */ dress(p: Sheet<string>) { pics = p; }, picture,
    open() { on = true; root.hidden = false; const r = root.getBoundingClientRect(); x = r.left + r.width * 0.4; y = r.top + r.height * 0.45; show(); const now_ = root.querySelector<HTMLElement>('.goods .tile.on'); now_?.scrollIntoView({ block: 'center' }); if (now_) { const b = now_.getBoundingClientRect(); x = b.x + b.width / 2; y = b.y + b.height / 2; } move(0, 0); },
    close() { on = false; root.hidden = true; root.replaceChildren(); over = null; },
    move,
    /** The wheel: on over the goods. */ scroll(way: number) { const g = root.querySelector('.goods'); if (g) { g.scrollTop += way * 150; move(0, 0); } },
    /** To the next page of it. */ turn(way: number) { page = (page + way + PAGES.length) % PAGES.length; show(); const g = root.querySelector('.goods'); if (g) g.scrollTop = 0; },
    /** Picks what the pointer is on. */
    click() {
      const e = under(); if (!e) return; const { dataset: d } = e, now = o.now();
      if (d.page) { page = Number(d.page); show(); const g = root.querySelector('.goods'); if (g) g.scrollTop = 0; return; }
      if (d.paint) { o.pick({ ...now.plan, paint: Number(d.paint) }); show(); return; }
      if (now.lock(d.kind as Kind, Number(d.mat))) { e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); return; }
      this.close(); o.pick({ kind: d.kind as Kind, mat: Number(d.mat), paint: now.plan.paint });
    },
  };
}
