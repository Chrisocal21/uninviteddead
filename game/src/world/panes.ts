/**
 * The windows of the buildings you cannot go into. There is nothing in those buildings: the shader works out where a look through the glass would land in a room
 * behind it, and paints that. On the glass: eighteen years of dust, sometimes curtains, and the sky over the trees across the street. A broken one has a hole with a rim of teeth, and boards behind it if somebody nailed it shut.
 */
import { BufferAttribute, BufferGeometry, MeshStandardNodeMaterial, type Node, type Texture } from 'three/webgpu';
import { Fn, abs, atan, attribute, cameraPosition, clamp, float, floor, fract, max, min, mix, normalWorldGeometry, normalize, pmremTexture, positionWorld, property, reflect, select, sin, smoothstep, step, texture, varying, vec2, vec3 } from 'three/tsl';
import { skyLight } from '../land/world/indoors';
import { town } from './age';

/** The room behind a window, in the wall's own frame, and what sort it is. `luck`: 0 to 1023, decides the rest; windows with the same luck and room look into the same room. */
export type Behind = { x0: number; x1: number; y0: number; y1: number; deep: number; kind: 'home' | 'shop' | 'work'; luck: number };
const KINDS = { home: 0, shop: 1, work: 2 };
/** What is left of the glass: all of it, a hole with cracks round it, only a rim, or a rim in the lower or the upper half. And what is nailed up behind it. */
export const REST = { whole: 0, holed: 1, rim: 2, low: 3, high: 4 } as const, NAILED = { no: 0, boards: 1, sheet: 2 } as const;
/** Both in one number. */
export const brokenAs = (rest: keyof typeof REST, nailed: keyof typeof NAILED = 'no') => REST[rest] + 5 * NAILED[nailed];

export type Glass = { x: number; y: number; z: number; ux: number; uz: number; w: number; h: number; /** The window it is in (`ways.ts`), where it can still be broken. */ way?: string };
export class Panes {
  private pos: number[] = []; private nor: number[] = []; private room: number[] = []; private win: number[] = []; private who: number[] = []; private idx: number[] = [];
  private ox = 0; private oy = 0; private oz = 0; private c = 1; private s = 0;
  /** As in `Kit`: the wall faces +z. */
  /** See `Kit.base`. */
  base: { x: number; z: number; yaw: number } | null = null;
  at(x: number, y: number, z: number, yaw = 0): this { const b = this.base; if (b) { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), u = x; x = b.x + u * c + z * s; z = b.z - u * s + z * c; yaw += b.yaw; } this.ox = x; this.oy = y; this.oz = z; this.c = Math.cos(yaw); this.s = Math.sin(yaw); return this; }
  get triangles() { return this.idx.length / 3; }
  /** One sheet of glass. `bare`: no curtains in it, as in a door or over a shop window. `how`: how it is broken (`brokenAs`). */
  add(x0: number, x1: number, y0: number, y1: number, z: number, r: Behind, bare = false, how = 0): this {
    const n = this.pos.length / 3;
    for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) {
      this.pos.push(this.ox + x * this.c + z * this.s, this.oy + y, this.oz - x * this.s + z * this.c); this.nor.push(this.s, 0, this.c);
      this.room.push(x - r.x0, y - r.y0, r.x1 - r.x0, r.y1 - r.y0); this.win.push(x - x0, y - y0, x1 - x0, y1 - y0); this.who.push(r.luck, KINDS[r.kind], r.deep, (bare ? 1 : 0) + Math.round((Math.abs(x0 * 13.7 + y0 * 5.3 + this.ox * 3.1 + this.oz * 7.7) % 1) * 255) * 2 + how * 512);
    }
    this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3); return this;
  }
  /** How many sheets there are, and what the ones from the `from`th on look like: the lower left corner, the way to the right, how wide and high. Only whole ones. */
  get sheets() { return this.idx.length / 6; }
  whole(from: number): Glass[] {
    const out: Glass[] = []; for (let k = from; k < this.sheets; k++) { const i = k * 12, p = this.pos, w = Math.hypot(p[i + 3] - p[i], p[i + 5] - p[i + 2]); if (this.who[k * 16 + 3] < 512 && w > 0) out.push({ x: p[i], y: p[i + 1], z: p[i + 2], ux: (p[i + 3] - p[i]) / w, uz: (p[i + 5] - p[i + 2]) / w, w, h: p[i + 7] - p[i + 1] }); } return out;
  }
  geometry(): BufferGeometry {
    const g = new BufferGeometry(), put = (name: string, a: number[], k: number) => g.setAttribute(name, new BufferAttribute(new Float32Array(a), k));
    put('position', this.pos, 3); put('normal', this.nor, 3); put('_in', this.room, 4); put('_win', this.win, 4); put('_who', this.who, 4); g.setIndex(this.idx); g.computeBoundingSphere(); return g;
  }
}

type F = Node<'float'>; type V3 = Node<'vec3'>;
/** One of a few colors, by luck. */
const oneOf = (h: F, list: [number, number, number][]): V3 => list.slice(1).reduce((m, c, i) => select(h.greaterThan((i + 1) / list.length), vec3(...c), m) as unknown as V3, vec3(...list[0]) as unknown as V3);
const PAPER: [number, number, number][] = [[0.44, 0.39, 0.29], [0.3, 0.35, 0.3], [0.5, 0.47, 0.4], [0.4, 0.27, 0.21], [0.27, 0.31, 0.37], [0.47, 0.4, 0.33]];
const CLOTH: [number, number, number][] = [[0.5, 0.44, 0.33], [0.3, 0.35, 0.42], [0.42, 0.22, 0.18], [0.55, 0.54, 0.5], [0.26, 0.33, 0.26], [0.46, 0.38, 0.4]];
/** How the sky and the trees across the street look in a pane. */
export function mirrored(env: Texture, way: V3, blur: number): V3 {
  const az = atan(way.z, way.x), trees = float(0.13).add(sin(az.mul(5).add(1.3)).mul(0.035)).add(sin(az.mul(17)).mul(0.02)).add(sin(az.mul(43).add(2)).mul(0.014)).add(sin(az.mul(97)).mul(0.008));
  const over = (pmremTexture(env, normalize(vec3(way.x, max(way.y, 0.02), way.z)), float(blur)) as unknown as Node<'vec4'>).rgb;
  return mix(skyLight.mul(vec3(0.07, 0.085, 0.055)), over, smoothstep(trees.sub(0.012), trees.add(0.022), way.y)) as unknown as V3;
}
/** The sheen of glass seen from `slant` (the cosine of the angle to straight on): both its faces. */
export const sheen = (slant: F): F => float(0.075).add(float(0.925).mul(float(1).sub(slant).pow(5))) as unknown as F;

/** `cards`: pictures of furniture seen from the front, eight across and four down (home, shop, work, work). */
export function paneMaterial(env: Texture, weather: Texture, cards: Texture | null): MeshStandardNodeMaterial {
  const m = new MeshStandardNodeMaterial({ metalness: 0 }); m.name = 'panes';
  const room = varying(attribute('_in', 'vec4') as Node<'vec4'>), win = varying(attribute('_win', 'vec4') as Node<'vec4'>), who = varying(attribute('_who', 'vec4') as Node<'vec4'>);
  const glow = property('vec3', 'paneGlow') as unknown as V3 & { assign(v: unknown): void }, dull = property('float', 'paneDull') as unknown as F & { assign(v: unknown): void };
  m.colorNode = Fn(() => {
    const n = normalWorldGeometry, t = vec3(n.z, 0, n.x.negate()), see = positionWorld.sub(cameraPosition).toVar(), far = see.length().toVar(), v = see.div(far).toVar();
    const luck = floor(who.x.add(0.5)), h = (k: number) => fract(sin(luck.mul(k).add(k * 1.7)).mul(4375.85)) as unknown as F, state = floor(who.w.mul(0.5).add(0.01)), how = floor(state.div(256).add(0.001)), own = state.sub(how.mul(256)), nailed = floor(how.div(5).add(0.01)), rest = how.sub(nailed.mul(5)).toVar(), mine = (k: number) => fract(sin(own.mul(k).add(luck.mul(0.37)).add(k)).mul(4375.85)) as unknown as F, bare = fract(who.w.mul(0.5)).greaterThan(0.2);
    const shop = who.y.greaterThan(0.5).and(who.y.lessThan(1.5)), work = who.y.greaterThan(1.5);
    // the look goes on into the room until it meets a wall, the floor or the ceiling
    const r = vec3(v.dot(t), v.y, max(v.dot(n).negate(), 0.03)).toVar(), o = vec3(room.x, room.y, 0), size = vec3(room.z, room.w, who.z);
    const inv = vec3(1).div(vec3(select(abs(r.x).lessThan(1e-3), 1e-3, r.x), select(abs(r.y).lessThan(1e-3), 1e-3, r.y), r.z)), ends = max(o.negate().mul(inv), size.sub(o).mul(inv)).toVar(), d = min(min(ends.x, ends.y), ends.z).toVar(), p = o.add(r.mul(d)).toVar();
    const paper = select(work, vec3(0.3, 0.3, 0.28), oneOf(h(3.1), PAPER)), away = float(1).div(p.z.mul(0.5).pow(2).add(1)), corner = min(min(p.x, size.x.sub(p.x)), 1).mul(0.35).add(0.65);
    const isBack = ends.z.lessThanEqual(min(ends.x, ends.y)), isLevel = ends.y.lessThan(min(ends.x, ends.z)), down = r.y.lessThan(0);
    const wall = paper.mul(mix(0.82, 1, smoothstep(0, 0.25, p.y.sub(0.12)))).mul(corner), side = paper.mul(0.72).mul(smoothstep(-0.3, 1.1, p.z)), ground = select(h(5.3).greaterThan(0.5), vec3(0.2, 0.125, 0.075), vec3(0.19, 0.175, 0.15)).mul(smoothstep(-0.2, 0.7, p.z)).mul(1.25), top = vec3(0.42, 0.4, 0.35).mul(0.62);
    const c = select(isBack, wall, select(isLevel, select(down, ground, top), side)).mul(away.mul(0.95).add(0.045)).toVar();
    if (cards) { // furniture: standing against the back wall, and something nearer
      const put = (depth: F, wide: number, high: number, slot: F, from: F, on: Node<'bool'>, many: Node<'bool'>) => {
        const q = o.xy.add(r.xy.mul(depth.div(r.z))), at = q.x.sub(from).div(wide), u = select(many, fract(at), at), k = select(many, slot.add(floor(at)), slot), y = q.y.div(high), cell = floor(fract(sin(k.mul(12.9)).mul(437.5)).mul(8)), row = select(many, float(1), float(0)).add(select(work, float(2), float(0)));
        const px = texture(cards, vec2(cell.add(clamp(u, 0.01, 0.99)).div(8), float(3).sub(row).add(clamp(y, 0.01, 0.99)).div(4))).level(max(far.add(depth).div(6).log2(), 0)) as unknown as Node<'vec4'>;
        const seen = on.and(depth.lessThan(d.mul(r.z).add(0.02))).and(u.greaterThan(0)).and(u.lessThan(1)).and(y.greaterThan(0)).and(y.lessThan(1)).and(q.x.greaterThan(0.05)).and(q.x.lessThan(size.x.sub(0.05)));
        c.assign(mix(c, px.rgb.mul(float(1).div(depth.mul(0.5).pow(2).add(1)).mul(0.95).add(0.045)), px.a.mul(select(seen, 1, 0))));
      };
      put(size.z.sub(0.3), 2.2, 2.2, h(7.7).mul(97), h(9.1).mul(0.7).add(0.1), h(11.3).lessThan(0.85), shop.or(work)); put(size.z.mul(0.42), 2.2, 2.2, h(13.7).mul(89).add(3), h(15.1).mul(size.x.sub(1.6)).sub(0.3), h(17.9).lessThan(0.5).or(shop), shop);
    }
    // curtains and blinds hang just behind the glass, in the light from outside
    const w = win.z, q = win.xy.add(r.xy.mul(float(0.07).div(r.z))), f = q.x.div(w), y = win.w.sub(q.y), kind = mine(2.3);
    const pull = mine(4.9).mul(0.2).add(0.17).mul(float(1).sub(sin(clamp(q.y.div(win.w), 0, 1).mul(2.6)).mul(0.22))), left = step(f, pull), right = step(float(1).sub(pull), f);
    const drawn = select(kind.lessThan(0.36), max(left, right), select(kind.lessThan(0.48), left, select(kind.lessThan(0.62), step(0.025, abs(f.sub(0.55))), float(0)))) as unknown as F;
    const slats = kind.greaterThan(0.62).and(kind.lessThan(0.8)), length = mine(6.7).mul(0.6).add(0.4).mul(win.w).add(sin(floor(q.x.mul(3)).mul(7)).mul(0.03)), slat = fract(q.y.add(sin(q.x.mul(2.1)).mul(0.012)).div(0.055)), blind = select(slats.and(y.lessThan(length)), smoothstep(0.14, 0.2, slat), 0);
    const fold = sin(q.x.mul(58).add(sin(q.y.mul(2.3)).mul(0.9)).add(mine(8.3).mul(6))).mul(0.5).add(0.5), home = who.y.lessThan(0.5).and(bare.not()).and(how.lessThan(0.5)), hung = select(home, max(drawn, blind), 0).toVar();
    const cloth = select(slats, vec3(0.5, 0.48, 0.41).mul(slat.mul(0.5).add(0.45)), oneOf(mine(3.7), CLOTH).mul(fold.mul(0.6).add(0.36)));
    // a hole somebody made, mostly near a corner, with cracks running out from it
    const holed = rest.greaterThan(0.5).and(rest.lessThan(1.5)), least = min(win.z, win.w), hole = win.xy.sub(win.zw.mul(vec2(mine(14.3).mul(0.8).add(0.1), mine(16.1).mul(0.8).add(0.1)))), away_ = hole.length(), turn = atan(hole.y, hole.x).mul(3.5 / Math.PI).add(mine(18.3).mul(5)), ray = fract(turn), teeth = abs(ray.sub(0.5)).add(abs(fract(turn.mul(2).add(0.3)).sub(0.5)).mul(0.5)), reach = away_.div(least.mul(teeth.mul(0.8).add(0.2)));
    const line = abs(fract(turn.add(sin(away_.mul(11)).mul(0.07))).sub(0.5)).mul(away_).mul((2 * Math.PI) / 7), thin = far.mul(0.0008).add(0.004), crack = select(holed, smoothstep(thin, thin.mul(0.2), line).mul(smoothstep(4.2, 1.2, reach.mul(mine(21.7).mul(0.8).add(0.6)))).mul(step(1, reach)), 0);
    // or only a rim of teeth, all round the pane or round half of it
    const mid = win.w.mul(0.5), y0 = select(rest.greaterThan(3.5), mid, 0), y1 = select(rest.greaterThan(2.5).and(rest.lessThan(3.5)), mid, win.w), top_ = min(min(win.z, y1.sub(y0)), 1.15);
    const saw = (s: F, k: number, wide: number, high: number) => { const i = floor(s.div(wide)), u = fract(s.div(wide)), dice = (m: number) => fract(sin(i.mul(12.9).add(own.mul(0.71)).add(luck.mul(0.13)).add(k * 7.1 + m)).mul(4375.85)), peak = dice(3.3).mul(0.7).add(0.15), t = dice(9.7); return select(u.lessThan(peak), u.div(peak), float(1).sub(u).div(float(1).sub(peak))).mul(t.mul(t).mul(high).mul(top_)); };
    const tooth = (s: F, k: number) => max(saw(s, k, 0.15, 0.27), saw(s.add(k * 0.17), k + 4, 0.37, 0.68)).add(0.012), rim = max(max(tooth(win.y as unknown as F, 0).sub(win.x), tooth(win.y as unknown as F, 1).sub(win.z.sub(win.x))), max(tooth(win.x as unknown as F, 2).sub(win.y.sub(y0)), tooth(win.x as unknown as F, 3).sub(y1.sub(win.y)))), open = rest.greaterThan(1.5).and(win.y.greaterThan(y0)).and(win.y.lessThan(y1)).and(rim.lessThan(0));
    const gone = max(select(holed, step(reach, 1), 0), select(open, 1, 0)).toVar(), shines = select(rest.greaterThan(1.5).and(rim.greaterThan(0)), smoothstep(far.mul(0.0011).add(0.008), 0, rim), 0); // the broken edge catches the light
    const cloud = texture(weather, vec2(positionWorld.dot(t), positionWorld.y.mul(0.4)).mul(0.21)), edge = min(min(win.x, win.z.sub(win.x)), min(win.y, win.w.sub(win.y)));
    const film = clamp(smoothstep(0.35, 0.9, cloud.r).mul(0.34).add(cloud.g.mul(0.14)).add(smoothstep(0.16, 0, edge).mul(0.3)).add(smoothstep(0.4, 0, win.y).mul(0.12)).add(0.05).add(mine(20.9).pow(3).mul(0.25)).add(select(rest.greaterThan(1.5), 0.5, select(holed, 0.16, 0))), 0, 0.85).mul(0.2 + 0.8 * town.age).mul(float(1).sub(gone)).toVar();
    const bent = normalize(n.add(t.mul(cloud.r.sub(0.5).mul(0.05))).add(vec3(0, 1, 0).mul(cloud.b.sub(0.5).mul(0.03)))), way = reflect(v, bent) as unknown as V3, shine = mirrored(env, way, 0.12).mul(sheen(r.z as unknown as F)).mul(float(1).sub(film.mul(0.75))).mul(float(1).sub(gone));
    // what somebody nailed over it from inside: boards, each crooked in its own way and of its own length, one of them gone here and there, or a sheet of plywood that slid down on one side
    const b = win.xy.add(r.xy.mul(float(0.05).div(r.z))), row_ = b.y.div(0.27), nth = floor(row_), fresh = fract(sin(nth.mul(17.3).add(own.mul(0.9))).mul(4375.85)), other = fract(sin(nth.mul(29.7).add(own.mul(1.3))).mul(4375.85)), side_ = b.x.div(win.z).sub(0.5), slit = fract(row_).add(side_.mul(win.z).mul(other.sub(0.5)).mul(0.6)), wood = texture(weather, vec2(b.x.mul(0.31).add(nth.mul(0.37)), b.y.mul(3.7))) as unknown as Node<'vec4'>;
    const plank = step(0.16, slit).mul(step(slit, fresh.mul(0.16).add(0.68))).mul(step(0.12, fresh)).mul(step(select(other.lessThan(0.3), -0.22, -9), side_)).mul(step(side_, select(other.greaterThan(0.72), 0.24, 9))), sheet = nailed.greaterThan(1.5), seam = smoothstep(0.004, 0.012, abs(b.x.sub(win.z.mul(0.5)))), up_ = select(nailed.greaterThan(0.5), select(sheet, select(win.z.greaterThan(1.3), seam, 1).mul(step(b.y, win.w.mul(mine(25.1).mul(0.26).add(0.64)).add(side_.mul(win.z).mul(mine(26.3).sub(0.5)).mul(0.6)))), plank), 0).toVar();
    const lumber = select(sheet, vec3(0.46, 0.37, 0.27).mul(wood.r.mul(0.5).add(0.6)), vec3(0.42, 0.34, 0.255).mul(fresh.mul(0.7).add(0.55)).mul(wood.g.mul(0.7).add(0.55)));
    // a room with no light but what comes in is dark through a hole, and darker still between boards
    const dim = select(nailed.greaterThan(0.5), 0.03, select(rest.greaterThan(0.5), 0.05, 1 - 0.45 * town.age));
    glow.assign(c.mul(skyLight).mul(1.25).mul(dim).mul(float(1).sub(hung)).mul(float(1).sub(up_)).mul(float(1).sub(film)).add(shine).add(crack.mul(0.07).add(shines.mul(0.075)).mul(skyLight)));
    dull.assign(mix(0.09, 0.8, max(film, gone)));
    return mix(cloth.mul(hung).mul(1.25 - 0.55 * town.age).add(lumber.mul(up_)), select(rest.greaterThan(1.5), vec3(0.44, 0.47, 0.45), vec3(0.24, 0.225, 0.19)), film);
  })();
  m.emissiveNode = glow; m.roughnessNode = dull; m.envNode = vec3(0) as unknown as Node; return m;
}
