import { Box3, Mesh, Vector3, type MeshStandardMaterial, type Object3D } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { RECIPES, RECIPE_IDS } from '../src/camp/recipes';
import { mixOf } from '../src/camp/mix';
import { BROTH, BUILT, bowlWith, lumps } from '../src/hud/things';

/** One that never ends stops the whole game while it loads, as the coffee without anything in it did on Jan 1, 2027. */
describe('the things that are made in code', () => {
  it.each(Object.keys(BUILT))('%s can be made, and is there', (id) => { const box = new Box3().setFromObject(BUILT[id as keyof typeof BUILT]()); expect(box.isEmpty()).toBe(false); expect(Number.isFinite(box.min.x + box.max.y)).toBe(true); }, 5000);
  it('a drink with nothing in it has no lumps', () => { expect(lumps(0.3, 0.3, [])).toEqual([]); expect(lumps(0.3, 0.3, BROTH.coffee.bits)).toEqual([]); expect(lumps(0.3, 0.3, BROTH.berryTea.bits).length).toBe(2); });
  /** Its shapes, colors and size, in a word. What lies on a grate has its color in its skin, where this does not see it. */
  const word = (o: Object3D) => { const all: string[] = []; o.traverse((m) => { if (m instanceof Mesh) all.push(`${m.geometry.getAttribute('position').count} ${(m.material as MeshStandardMaterial).color.getHexString()}`); }); const s = new Box3().setFromObject(o).getSize(new Vector3()); return `${all.sort().join()} ${s.toArray().map((v) => v.toFixed(2)).join()}`; };
  it('no two dishes look the same', () => { const ids = [...new Set([...RECIPE_IDS.map((r) => RECIPES[r].makes), 'pemmican', 'saltJerky', 'drySausage', 'trailMix', 'burger', 'salad', 'campSalt', 'stewMix', 'sausage', 'salted'])].filter((i): i is keyof typeof BUILT => i in BUILT), words = ids.map((i) => word(BUILT[i]())); expect(ids.length).toBeGreaterThan(35); expect(ids.filter((_, k) => words.indexOf(words[k]) !== k)).toEqual([]); });
  it('a bowl shows what went into it', () => { const a = bowlWith('stew', mixOf([], ['raw', 'carrot', 'potato']))!, b = bowlWith('stew', mixOf([], ['fish', 'nettle']))!; expect(word(a)).not.toBe(word(b)); expect(word(a)).not.toBe(word(BUILT.stew())); expect(bowlWith('stew', undefined)).toBeNull(); expect(bowlWith('stew', mixOf(['broth']))).toBeNull(); expect(bowlWith('cooked', mixOf([], ['raw']))).toBeNull(); });
});
