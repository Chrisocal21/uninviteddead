import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { memoryOf } from '../src/friend/memory';
import { notesOf } from '../src/phone/rules';
import { AREAS } from '../src/menu/region';
import data from '../src/roadmap/roadmap.json';
import { OURS, ours } from '../src/world/names';
import { TOWNS } from '../src/world/places';
import { asks } from '../src/travel/edge';
import { GATES } from '../src/world/places';

const REAL = Object.keys(OURS), names = Object.values(OURS);
/** What is written in a source file, without what is only said to whoever reads the code. */
const spoken = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.ts$/.test(e.name) ? [join(dir, e.name)] : []));
describe('our own names', () => {
  it('no place is called by its real name anywhere in the game', () => {
    const word = new RegExp(`\\b(${REAL.join('|')})\\b`), bad = [...files('src'), 'index.html'].filter((f) => !/[\\/]world[\\/]names\.ts$|[\\/]trace[\\/]/.test(f)).flatMap((f) => spoken(readFileSync(f, 'utf8')).replace(/OURS(\.\w+|\['[^']+'\])/g, '').split('\n').filter((l) => word.test(l.replace(/(skin|cover)\('Concrete'/g, ''))).map((l) => `${f}: ${l.match(word)![0]}`)); // concrete is also what walls are made of
    expect(bad).toEqual([]);
  });
  it('turns what an old save or the list behind the roadmap says into ours, and leaves ours alone', () => {
    expect(ours('Concrete to Rockport, by the Skagit River')).toBe("Silo Falls to Barlow's Crossing, by the Stillwater River"); expect(ours('Concrete High School')).toBe('Silo Falls High School'); expect(ours('a concrete floor')).toBe('a concrete floor'); for (const n of names) expect(ours(n)).toBe(n);
    expect(new RegExp(`\\b(${REAL.join('|')})\\b`).test(ours(JSON.stringify(data)))).toBe(false); expect(JSON.parse(ours(JSON.stringify(data)))).toBeTruthy();
  });
  it('every place has one of its own', () => { expect(new Set(names).size).toBe(names.length); expect(TOWNS.concrete.name).toBe('Silo Falls'); expect(new Set(AREAS.map((a) => a.name)).size).toBe(AREAS.length); expect(asks(GATES.concrete[0], false, true).name).toBe(TOWNS.rockport.name); });
  it('an old save opens, and its memories and notes say our names', () => { expect(memoryOf({ list: [{ k: 'trip', d: 2, h: 9, at: 'Concrete', to: 'Rockport', t: 1 }], sums: { trip: 1 } }).list[0]).toMatchObject({ at: 'Silo Falls', to: "Barlow's Crossing" }); expect(notesOf([{ id: 1, day: 1, hour: 8, town: 'Concrete', text: 'I live in Concrete' }])[0]).toMatchObject({ town: 'Silo Falls', text: 'I live in Concrete' }); });
});
