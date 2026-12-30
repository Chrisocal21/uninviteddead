/** The ring of orders for your companion, over the game while you hold the key. What stands in it comes from outside. */
import { Pointer, place } from '../friend/wheel';

/** Line drawings, 24 by 24. */
const ICONS = {
  idea: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z',
  there: 'M12 21s6-5.6 6-10.5a6 6 0 0 0-12 0C6 15.4 12 21 12 21zM12 12.7a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z',
  close: 'M8.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.2 19.5c0-3 2.2-5.3 5.3-5.3s5.3 2.3 5.3 5.3M16 11.3a2.5 2.5 0 1 0-.6-4.9M16.2 14.3c2.6.2 4.6 2.3 4.6 5.2',
  apart: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  back: 'M12 3l7.5 2.8v5.6c0 4.6-3.1 7.9-7.5 9.6-4.4-1.7-7.5-5-7.5-9.6V5.8L12 3zM8.6 11.8l2.5 2.5 4.4-4.7',
  wood: 'M12 21v-5M12 3L7 9.5h2.8L5.5 16h13l-4.3-6.5H17L12 3z',
  fiber: 'M12 21c0-6-.5-10-6.5-13 .3 5 2.3 8.3 6.5 9M12 21c0-7 1-13 7-16 .6 6.5-1.8 10.8-7 12',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.3 15.3L20.5 20.5',
  come: 'M20 12H5M11 5.5L4.5 12l6.5 6.5',
  parts: 'M20.2 5.6a4.7 4.7 0 0 1-6.2 6.1L6.6 19a1.9 1.9 0 0 1-2.7-2.7l7.4-7.3a4.7 4.7 0 0 1 6.1-6.2l-2.8 2.8.6 2.5 2.4.6 2.6-3.1z',
} as const;
export type Icon = keyof typeof ICONS;
export type Order = { icon: Icon; label: string; about: string; /** It is what they do now. */ on?: boolean; /** Why not now. */ no?: string; act(): string };
export const MANY = 8;

export function createOrders(root: HTMLElement) {
  const el = (into: HTMLElement, cls: string, tag = 'div') => { const e = document.createElement(tag); e.className = cls; into.append(e); return e; };
  const ring = el(root, 'ring'), mid = el(root, 'mid'), name = el(mid, 'name', 'strong'), doing = el(mid, 'doing', 'span'), about = el(mid, 'about', 'p');
  const slots = Array.from({ length: MANY }, (_, i) => {
    const b = el(ring, 'slot'), { x, y } = place(i, MANY); b.style.left = `${50 + x * 50}%`; b.style.top = `${50 + y * 50}%`;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS(svg.namespaceURI, 'path') as SVGPathElement; svg.setAttribute('viewBox', '0 0 24 24'); svg.append(path); b.append(svg);
    return { b, path, text: el(b, '', 'span') };
  });
  const hand = new Pointer(MANY); let all: Order[] = [], up = false, was: number | null | undefined, thought = '';
  const draw = () => {
    const i = hand.at; if (i === was) return; was = i; slots.forEach(({ b }, k) => b.classList.toggle('lit', k === i));
    const o = i === null ? null : all[i]; about.textContent = o ? (o.no ?? o.about) : thought; about.classList.toggle('no', !!o?.no); about.classList.toggle('says', !o);
  };
  return {
    get on() { return up; },
    /** `says`: what they think themself, while you point at nothing. */
    open(orders: Order[], who: string, does: string, says: string) {
      all = orders; name.textContent = who; doing.textContent = does; thought = says;
      slots.forEach(({ b, path, text }, i) => { const o = orders[i]; path.setAttribute('d', ICONS[o.icon]); text.textContent = o.label; b.classList.toggle('on', !!o.on); b.classList.toggle('off', !!o.no); });
      hand.clear(); was = undefined; draw(); up = true; root.classList.add('on');
    },
    point(dx: number, dy: number) { hand.move(dx, dy); draw(); }, stick(x: number, y: number) { hand.stick(x, y); draw(); },
    /** It goes away. What you pointed at, if anything. */
    shut(): Order | null { if (!up) return null; up = false; root.classList.remove('on'); const i = hand.at; return i === null ? null : all[i]; },
  };
}
export type Orders = ReturnType<typeof createOrders>;
