import { describe, expect, it } from 'vitest';
import { APPS, BODY, CHARGES, FIRST, LETTERS, NOTES, PHOTOS, USES, after, almanac, batteryOf, begin, boxOn, heading, heldAt, keepNotes, lensAt, loadNotes, notesOf, percent, stamp, zoomed, type Note } from '../src/phone/rules';
import { ICONS } from '../src/phone/icons';
import { reachAt } from '../src/player/deeds';
import { standard } from '../src/player/keys';

const shelf = () => { const all = new Map<string, string>(); return { all, getItem: (k: string) => all.get(k) ?? null, setItem: (k: string, v: string) => { all.set(k, v); } }; };
describe('the battery', () => {
  it('goes down slowly in your pocket, about four days from full, faster while you look at it and fastest with the camera up', () => { expect(after(100, 3600, 'off', false)).toBeCloseTo(40); expect(USES.off).toBeLessThan(USES.screen); expect(after(50, 60, 'screen', false)).toBeCloseTo(50 - USES.screen); expect(after(50, 60, 'camera', false)).toBeLessThan(after(50, 60, 'screen', false)); });
  it('charges, also while you use it, and never past full or below empty', () => { expect(after(50, 60, 'camera', true)).toBeCloseTo(50 + CHARGES - USES.camera); expect(after(99, 600, 'off', true)).toBe(100); expect(after(1, 600, 'screen', false)).toBe(0); });
  it('says 0 only when it is dead', () => { expect(percent(0.2)).toBe('1%'); expect(percent(0)).toBe('0%'); expect(percent(100)).toBe('100%'); expect(percent(62)).toBe('62%'); });
  it('comes out of any save', () => { expect(batteryOf(undefined)).toBe(FIRST); expect(batteryOf('x')).toBe(FIRST); expect(batteryOf(NaN)).toBe(FIRST); expect(batteryOf(0)).toBe(0); expect(batteryOf(-5)).toBe(0); expect(batteryOf(300)).toBe(100); });
});
describe('notes', () => {
  const at = { day: 3, hour: 14.5, town: 'Concrete' };
  it('puts the newest on top, each with a number of its own, until there is no more room', () => { const all: Note[] = []; for (let i = 0; i < NOTES; i++) expect(begin(all, at)).not.toBeNull(); expect(begin(all, at)).toBeNull(); expect(new Set(all.map((n) => n.id)).size).toBe(NOTES); expect(all[0].id).toBe(NOTES); expect(stamp(all[0])).toBe('Day 3, 14:30'); });
  it('shows the first line that says anything', () => { expect(heading('\n  \n Water by the bridge \nmore')).toBe('Water by the bridge'); expect(heading('  ')).toBe('Empty note'); expect(heading('x'.repeat(80)).length).toBeLessThanOrEqual(36); });
  it('keeps them, but not the empty ones', () => { const s = shelf(), all: Note[] = []; begin(all, at)!.text = 'One'; begin(all, at); expect(keepNotes(s, all)).toBe(true); expect(loadNotes(s).map((n) => n.text)).toEqual(['One']); expect([...s.all.keys()].every((k) => k.startsWith('uninvited-dead:'))).toBe(true); });
  it('reads nonsense without falling over', () => { const s = shelf(); s.setItem('uninvited-dead:notes', '{oops'); expect(loadNotes(s)).toEqual([]); expect(loadNotes(null)).toEqual([]); expect(notesOf([null, 4, { id: 1 }, { id: 1.5, text: 'a' }, { id: 2, text: 'b', day: -4, hour: 99 }, { id: 2, text: 'again' }, { id: 3, text: 'y'.repeat(LETTERS + 50) }]).map((n) => [n.id, n.day, n.hour, n.text.length])).toEqual([[2, 1, 0, 1], [3, 1, 0, LETTERS]]); });
  it('says so when the browser will not keep them', () => { expect(keepNotes(null, [])).toBe(false); expect(keepNotes({ getItem: () => null, setItem: () => { throw new Error('full'); } }, [])).toBe(false); });
});
describe('the phone', () => {
  it('has a picture for every app, and room for some photos', () => { for (const a of APPS) expect(ICONS[a.id]).toContain('<svg'); expect(PHOTOS).toBeGreaterThan(9); });
  it('zooms in steps, in and out', () => { expect(zoomed(1, 1)).toBe(2); expect(zoomed(4, 1)).toBe(4); expect(zoomed(1, -1)).toBe(1); expect(lensAt(1)).toBeCloseTo(62); expect(lensAt(2)).toBeLessThan(lensAt(1)); expect(lensAt(4)).toBeGreaterThan(5); });
  it('knows the sun and the moon', () => { expect(almanac(12)).toMatchObject({ night: false, next: 'Dark in 8:30', light: '04:45', dark: '20:30' }); expect(almanac(23)).toMatchObject({ night: true, next: 'First light in 5:45' }); expect(almanac(12).moon.length).toBeGreaterThan(3); });
  it('stays on the page, left of the middle, on any screen', () => { for (const [w, h] of [[1920, 1080], [1366, 768], [2560, 1080], [1024, 768], [800, 1200], [640, 360]]) { const b = boxOn(w, h); expect(b.left).toBeGreaterThanOrEqual(0); expect(b.top).toBeGreaterThanOrEqual(0); expect(b.top + b.tall).toBeLessThanOrEqual(h); expect(b.left + b.wide).toBeLessThanOrEqual(w / 2 + 1); expect(b.wide / b.tall).toBeCloseTo(BODY.wide / BODY.tall); } });
  it('is held right behind its page: put on the screen again, it is that box', () => {
    for (const [w, h, fov] of [[1920, 1080, 68], [1024, 768, 80]]) { const b = boxOn(w, h), p = heldAt(b, w, h, fov, 1.25), k = h / (2 * Math.tan((fov * Math.PI) / 360) * -p.z); expect(p.z).toBeLessThan(-0.1); expect(w / 2 + p.x * k).toBeCloseTo(b.left + b.wide / 2); expect(h / 2 - p.y * k).toBeCloseTo(b.top + b.tall / 2); expect(BODY.tall * 1.25 * k).toBeCloseTo(b.tall); }
    const b = boxOn(1920, 1080); expect(heldAt(b, 1920, 1080, 68, 1.25, 0).y).toBeLessThan(heldAt(b, 1920, 1080, 68, 1.25, 1).y);
  });
  it('is in the left hand from start to end, and has a key', () => { for (const k of [0.1, 0.3, 0.5, 0.7, 0.9]) expect(reachAt('phone', k).shows).toBe(true); expect(standard().phone[0]).toBe('KeyP'); });
});
