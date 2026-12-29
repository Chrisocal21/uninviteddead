import { describe, expect, it } from 'vitest';
import { rebind, restore } from '../src/player/keys';
import { BUTTONS, FIT, Presses, STILL, Steps, Turning, WIRES, aimed, choose, helpAt, moving, nearestTo, padName, read, refusedPad, shakeAt, stick, talking, usualPad, type Button, type Set_ } from '../src/player/pad';

const pad = (o: { index?: number; mapping?: string; axes?: number[]; down?: Button[]; pull?: Partial<Record<Button, number>> } = {}) => ({ index: o.index ?? 0, id: 'x', connected: true, mapping: o.mapping ?? 'standard', axes: o.axes ?? [0, 0, 0, 0], buttons: BUTTONS.map((b) => ({ pressed: !!o.down?.includes(b), value: o.pull?.[b] ?? Number(!!o.down?.includes(b)) })) });
const set = (...b: Button[]) => new Set(b), dt = 1 / 60;

describe('controller', () => {
  it('listens to the one in use, not the first in the list', () => {
    const dead = pad({ mapping: '' }), good = pad({ index: 1 });
    expect(choose([null, dead, good], -1)).toBe(good);
    expect(choose([dead, pad({ index: 1, down: ['A'] })], 0)?.index).toBe(1);
    expect(choose([dead, good], 0)).toBe(dead);
    expect(choose([null], 0)).toBeNull();
  });
  it('has a dead middle, reaches all the way, and keeps its direction', () => {
    expect(stick(0.1, 0.05, 0.14)).toEqual({ x: 0, y: 0 });
    const s = stick(0.6, 0.8, 0.14); expect(Math.hypot(s.x, s.y)).toBeCloseTo(1); expect(s.x / s.y).toBeCloseTo(0.75);
    expect(stick(0.16, 0, 0.14).x).toBeLessThan(0.05); // no jump out of the middle
  });
  it('reads triggers as pedals', () => {
    const h = read(pad({ pull: { RT: 0.5, LT: 0.02 } }), 0.14);
    expect(h.right).toBeGreaterThan(0.4); expect(h.right).toBeLessThan(0.6); expect(h.left).toBe(0); expect(h.down.has('RT')).toBe(true);
    expect(moving(read(pad(), 0.14))).toBe(false); expect(moving(h)).toBe(true);
  });
  it('gives every button one job in each set', () => {
    const { foot, truck } = usualPad();
    for (const s of [foot, truck, aimed(foot), WIRES, FIT, talking(foot), talking(truck), talking(aimed(foot))]) { const all = Object.values(s).flat().filter(Boolean); expect(new Set(all).size).toBe(all.length); for (const c of all) expect(refusedPad(c)).toBeNull(); }
    expect(refusedPad('Menu')).toBeTruthy(); expect(refusedPad('KeyA')).toBeTruthy();
  });
  it('tells a tap from a hold', () => {
    const p = new Presses(), { foot } = usualPad();
    expect(p.update(dt, set('X'), foot)).toEqual([]);
    expect(p.update(dt, set(), foot)).toEqual(['reload']);
    let got: string[] = []; for (let i = 0; i < 30; i++) got.push(...p.update(dt, set('X'), foot));
    expect(got).toEqual(['search']); expect(p.held.has('search')).toBe(true);
    expect(p.update(dt, set(), foot)).toEqual([]); expect(p.held.size).toBe(0);
    got = []; for (let i = 0; i < 30; i++) got.push(...p.update(dt, set('B'), foot));
    expect(got).toEqual(['crouch', 'crawl']); // down at once, then flat
  });
  it('fires at once, and a button held into a new seat does nothing until let go', () => {
    const p = new Presses(), { foot, truck } = usualPad();
    expect(p.update(dt, set('RT'), foot)).toEqual(['fire']);
    p.spend(set('X')); for (let i = 0; i < 40; i++) expect(p.update(dt, set('X'), truck)).toEqual([]);
    p.update(dt, set(), truck); expect(p.update(dt, set('X'), truck)).toEqual(['search']);
  });
  it('leans with the shoulders only while aiming', () => {
    const { foot } = usualPad(), p = new Presses();
    expect(p.update(dt, set('LB'), foot)).toEqual(['heal']); p.update(dt, set(), foot);
    expect(p.update(dt, set('LB'), aimed(foot))).toEqual(['leanLeft']); expect(aimed(foot).reload).toEqual(['X', '']);
  });
  it('steps through a list, once and then again while held', () => {
    const s = new Steps(), h = { ...STILL, move: { x: 0, y: 1 } }; let n = 0;
    for (let i = 0; i < 20; i++) if (s.update(dt, h)) n++;
    expect(n).toBe(1); for (let i = 0; i < 40; i++) if (s.update(dt, h)) n++; expect(n).toBeGreaterThan(3);
    s.spend(); expect(s.update(dt, h)).toBeNull(); s.update(dt, STILL); expect(s.update(dt, h)).toBe('Down');
  });
  it('turns gently in the middle, faster at the rim, slower while aiming', () => {
    const o = { speed: 1, aimSpeed: 1, aim: 0, help: 1, flip: false }, t = new Turning(), half = t.update(dt, { x: 0.5, y: 0 }, o).x, start = t.update(dt, { x: 1, y: 0 }, o).x; let full = 0;
    for (let i = 0; i < 40; i++) full = t.update(dt, { x: 1, y: 0 }, o).x;
    expect(half).toBeLessThan(start * 0.4); expect(full).toBeGreaterThan(start * 1.4);
    expect(new Turning().update(dt, { x: 1, y: 0 }, { ...o, aim: 1 }).x).toBeLessThan(start * 0.5);
    expect(new Turning().update(dt, { x: 0, y: 1 }, { ...o, flip: true }).y).toBeLessThan(0);
  });
  it('helps only near somebody, and never stops the stick', () => {
    expect(helpAt(0, 10)).toBeCloseTo(0.55); expect(helpAt(0.5, 10)).toBe(1); expect(helpAt(0, 80)).toBe(1);
    expect(shakeAt(0, 1, 0)).toBe(0); expect(shakeAt(12, 0.7, 0)).toBeGreaterThan(0.2); expect(shakeAt(20, 0, 0)).toBe(0);
  });
  it('changes a button, takes it from the other, and comes back from a save', () => {
    const { foot } = usualPad(), r = rebind(foot, 'reload', 0, 'Y');
    expect(r.taken).toBe('swap'); expect(r.binds.swap).toEqual(['', '']);
    const back = restore<Set_>(JSON.parse(JSON.stringify(r.binds)), usualPad().foot, refusedPad); expect(back).toEqual(r.binds);
    expect(restore<Set_>({ fire: ['KeyA', 'Menu'] }, usualPad().foot, refusedPad).fire).toEqual(['', '']);
    expect(restore<Set_>(null, usualPad().foot, refusedPad)).toEqual(foot);
  });
  it('names buttons for both makers', () => {
    expect(padName('X+', false)).toBe('Hold X'); expect(padName('X+', true)).toBe('Hold Square'); expect(padName('Up', true)).toBe('D-pad up'); expect(padName('LT', true)).toBe('L2');
  });
  it('finds the next thing on a page', () => {
    const b = (x: number, y: number) => ({ left: x, right: x + 80, top: y, bottom: y + 20 }), all = [b(200, 0), b(300, 0), b(200, 30), b(300, 30)];
    expect(nearestTo(all[0], all, 'Right')).toBe(1); expect(nearestTo(all[1], all, 'Down')).toBe(3); expect(nearestTo(all[2], all, 'Up')).toBe(0); expect(nearestTo(all[0], all, 'Left')).toBe(-1);
  });
});
