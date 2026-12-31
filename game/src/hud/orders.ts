/** The ring of orders for your companion, over the game while you hold the key. What stands in it comes from outside. */
import { Pointer, place } from '../friend/wheel';
import { ICONS, type Icon } from './icons';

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
