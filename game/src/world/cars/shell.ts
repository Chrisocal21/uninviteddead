/** The shell over the bed of a small pickup: molded, with round edges, tinted windows in rubber down both sides, and a glass hatch at the back that lifts. In the car's own metres, as in `body.ts`. */
import { steps, type Tools, type V } from './body';

/** From its back edge to the cab, half its width at the foot, how high its foot and its roof are, and where its side turns into the roof. */
export type Cap = { x0: number; x1: number; w: number; y: number; h: number };
const ROUND = 0.13, LEAN = 0.05, CROWN = 0.03, /** How far its back leans forward (m). */ RAKE = 0.14;
/** The side windows: from the back, from the cab, and how high (m). */
const PANE = { back: 0.2, cab: 0.16, y0: 0.13, y1: 0.4 };

export function capOn(t: Tools, { x0, x1, w, y, h }: Cap) {
  const side = h - CROWN - ROUND * 0.85, core = (): V => [(x0 + x1) / 2, y + h * 0.45, 0], long = x1 - x0, zr = w - LEAN - ROUND;
  /** Across it: 0 the foot, 1 where the side ends, 2 the edge of the roof, 3 the middle. Gives [how high, how far out]. */
  const across = (v: number): [number, number] => { if (v <= 1) return [v * side, w - v * LEAN]; if (v <= 2) { const a = ((v - 1) * Math.PI) / 2; return [side + Math.sin(a) * (h - CROWN - side), zr + Math.cos(a) * ROUND]; } const z = zr * (3 - v); return [h - CROWN * (z / zr) ** 2, z]; };
  /** On the skin. u: 0 the back, 1 the cab. `out`: further out. */
  const at = (u: number, v: number, out = 0): V => { const [yy, z] = across(v), tip = Math.max(0, 1 - (u * long) / 0.05) ** 2, soft = Math.max(0, Math.min(1, v - 1)); return [x0 + u * long + (1 - u) * RAKE * (yy / h), y + yy - tip * 0.02 * soft + (v > 1 ? out : 0), z - tip * 0.018 * soft + (v < 2 ? out : 0)]; };
  const ua = PANE.back / long, ub = 1 - PANE.cab / long, va = PANE.y0 / side, vb = Math.min(0.93, PANE.y1 / side), round = t.lo ? [1, 1.5, 3] : [1, 1.25, 1.5, 1.75, 2, 2.4, 3], tip_ = t.lo ? [0] : [0, 0.012, 0.027], us = t.lo ? [0, 1] : [...tip_, ua, ub, 1];
  /** The back, flat: k across it, and how high (m). */
  const edge = (yy: number) => w - (yy / side) * LEAN, back = (k: number, yy: number, out = 0): V => [x0 + RAKE * (yy / h) - out, y + yy, edge(yy) * k], foot = 0.07, lip = side - 0.035, inner = 0.9;
  const made = (o: { stuff: 'pale' | 'dash'; inward?: boolean }) => {
    const all = { ...o, rust: 0, core };
    t.skin(us, [0, va], (u, v) => at(u, v), all); t.skin(us, [vb, ...round], (u, v) => at(u, v), all); t.skin([...tip_, ua], [va, vb], (u, v) => at(u, v), all); t.skin([ub, 1], [va, vb], (u, v) => at(u, v), all);
    t.skin([0, 1], [0, foot], (k, v) => back(k, v), all); t.skin([0, 1], [lip, side], (k, v) => back(k, v), all); t.skin([inner, 1], [foot, lip], (k, v) => back(k, v), all);
    t.skin(round, [0, 1], (v, k) => { const p = at(0, v); return [x0 + RAKE * ((side + (p[1] - y - side) * k) / h), y + side + (p[1] - y - side) * k, p[2]]; }, all);
    t.skin([0, 1], [0, 1], (k, v) => [x1, y + v * side, (w - v * LEAN) * k], all); t.skin(round, [0, 1], (v, k) => { const [yy, z] = across(v); return [x1, y + side + (yy - side) * k, z]; }, all);
  };
  t.on('body', false, () => made({ stuff: 'pale' })); t.on('body', true, () => made({ stuff: 'dash', inward: true }));
  t.pane([ua, ub], [0, 1], (u, v) => at(u, va + (vb - va) * v, -0.008)); t.pane(steps(2, -inner, inner), [0, 1], (k, v) => back(k, foot + (lip - foot) * v, -0.006), true);
  t.on('body', true, () => {
    const rubber = { stuff: 'black' as const, core }, wide = 0.022, dv = wide / side, du = wide / long, m = (ua + ub) / 2;
    for (const [a, b] of [[va - dv, va + dv * 0.4], [vb - dv * 0.4, vb + dv]]) t.skin([ua - du, ub + du], [a, b], (u, v) => at(u, v, 0.006), rubber);
    for (const [a, b] of [[ua - du, ua + du * 0.4], [ub - du * 0.4, ub + du], [m - du * 0.5, m + du * 0.5]]) t.skin([a, b], [va, vb], (u, v) => at(u, v, 0.006), { ...rubber, stuff: a > ua && b < ub - du ? 'steel' : 'black' }); // the bar in the middle: one half slides
    for (const [a, b] of [[foot - wide, foot + 0.008], [lip - 0.008, lip + wide]]) t.skin([0, inner + 0.03], [a, b], (k, v) => back(k, v, 0.007), rubber); t.skin([inner - 0.012, inner + 0.03], [foot, lip], (k, v) => back(k, v, 0.007), rubber);
    t.skin([0, 1], [-0.012, 0.018], (u, v) => [x0 + u * long, y + v, w + 0.008], rubber); t.skin([0, 1], [-0.012, 0.018], (k, v) => [x0 - 0.008, y + v, (w + 0.008) * k], rubber); // it sits on a strip of foam
    for (const z of [0.2, 0.44]) t.skin([0.1, 0.9], [-1, -0.6, 0.6, 1], (u, k) => { const p = at(u, 3 - z / zr); return [p[0], p[1] + (Math.abs(k) > 0.9 ? -0.004 : 0.012), z + k * 0.035]; }, { stuff: 'pale', rust: 0, core }); // ribs, so the roof does not flutter
    const grip = back(0, foot + 0.005, 0.02); t.box(grip, [0.03, 0.03, 0.13], 'chrome', { one: true }); for (const k of [0.55]) { const p = back(k, lip + 0.03, 0.012); t.box(p, [0.025, 0.05, 0.07], 'steel'); }
    const lamp = back(0, side + 0.035, 0.008); t.box([lamp[0] + 0.012, lamp[1], 0], [0.03, 0.025, 0.2], 'red', { one: true });
  });
}
