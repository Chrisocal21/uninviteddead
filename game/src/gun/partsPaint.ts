/** What weapon parts and finishes are made of: steel, rubber, cloth, wood and paint, all painted here on a canvas while loading. Every material is of a kind the guns have already (the same maps, metalness not 0), so none of them builds a shader of its own. */
import { BufferAttribute, BufferGeometry, MeshStandardMaterial } from 'three/webgpu';
import { paintTexture } from './paint';

type Rgb = readonly [number, number, number];
/** Soft noise from 0 to 1 that repeats at the edges, this many patches across and down, for every dot of a picture at once: far quicker than asking dot by dot. */
function field(n: number, nx: number, ny: number, rnd: () => number): Float32Array {
  const g = Float32Array.from({ length: nx * ny }, rnd), out = new Float32Array(n * n), left = new Int32Array(n), right = new Int32Array(n), part = new Float32Array(n), soft = (t: number) => t * t * (3 - 2 * t);
  for (let x = 0; x < n; x++) { const X = (x * nx) / n, i = Math.floor(X); left[x] = i; right[x] = (i + 1) % nx; part[x] = soft(X - i); }
  for (let y = 0, o = 0; y < n; y++) { const Y = (y * ny) / n, j = Math.floor(Y), a = j * nx, b = ((j + 1) % ny) * nx, k = soft(Y - j); for (let x = 0; x < n; x++, o++) { const l = left[x], r = right[x], t = part[x], p = g[a + l], q = g[b + l], up = p + (g[a + r] - p) * t; out[o] = up + (q + (g[b + r] - q) * t - up) * k; } }
  return out;
}
const ramp = (v: number, lo: number, hi: number) => { const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo))); return t * t * (3 - 2 * t); };
// the color of the dot that is being painted: painters change it step by step
let R = 0, G = 0, B = 0;
const set = (c: Rgb) => { R = c[0]; G = c[1]; B = c[2]; }, to = (c: Rgb, k: number) => { if (k <= 0) return; if (k > 1) k = 1; R += (c[0] - R) * k; G += (c[1] - G) * k; B += (c[2] - B) * k; }, add = (n: number) => { R += n; G += n; B += n; }, times = (r: number, g = r, b = r) => { R *= r; G *= g; B *= b; };
type Brush = { /** Soft noise over the whole picture. */ f: (nx: number, ny: number) => Float32Array; rnd: () => number; n: number };
/** `dot`: the number of the dot, and where it is from 0 to 1, y down. `over`: lines and marks on top. */
type Painter = (b: Brush) => { dot(i: number, x: number, y: number): void; over?(g: CanvasRenderingContext2D): void };
const paint = (size: number, seed: number, painter: Painter) => paintTexture(size, seed, (g, n, rnd) => {
  const { dot, over } = painter({ f: (nx, ny) => field(n, nx, ny, rnd), rnd, n }), img = g.createImageData(n, n), d = img.data;
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { dot(i, x / n, y / n); const o = i * 4; d[o] = R; d[o + 1] = G; d[o + 2] = B; d[o + 3] = 255; }
  g.putImageData(img, 0, 0); over?.(g);
});
const scratches = (g: CanvasRenderingContext2D, { n, rnd }: Brush, many: number, color: string, long: number, wide = 0.7) => { g.strokeStyle = color; for (let i = 0; i < many; i++) { const x = rnd() * n, y = rnd() * n, a = (rnd() - 0.5) * 1.1 + (rnd() < 0.25 ? 1.2 : 0), l = rnd() * rnd() * long * n; g.lineWidth = 0.3 + rnd() * wide; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } };
/** Cloth and tape: the lower part of the picture is dark, where the next turn of a wrap lies over this one. */
const covered = (y: number) => 1 - 0.62 * ramp(y, 0.52, 0.74);

const RUST: Rgb = [104, 62, 38], DIRT: Rgb = [78, 62, 44];
/** Threads over and under each other: `many` of them across the picture, in two colors, the gaps between them this dark, and as uneven as `rough`. */
function woven(b: Brush, many: number, one: Rgb, two: Rgb, gap: Rgb, rough: number) {
  const { rnd } = b, across = Array.from({ length: many }, () => (rnd() - 0.5) * 44 * rough), down = Array.from({ length: many }, () => (rnd() - 0.5) * 44 * rough), dirt = b.f(5, 5), fluff = b.f(70, 70), deep = 0.75 - 0.2 * (1 - rough);
  return (i: number, x: number, y: number) => {
    const X = x * many, Y = y * many, u = Math.floor(X), w = Math.floor(Y), a = Math.sin(Math.PI * (X - u)), c = Math.sin(Math.PI * (Y - w)), up = (u + w) % 2 === 0;
    set(gap); const k = ramp(up ? a : c, 0, deep) * (0.72 + 0.28 * (up ? c : a)), t = up ? one : two, more = (up ? down[u] : across[w]) + fluff[i] * 26 - 18 + rnd() * 10; R += (t[0] + more - R) * k; G += (t[1] + more - G) * k; B += (t[2] + more - B) * k;
    to(DIRT, ramp(dirt[i], 0.55, 1) * 0.45); times(covered(y) * (y < 0.035 && fluff[i] < 0.42 + y * 8 ? 0.45 : 1));
  };
}
/** `tile`: how much of the thing one picture covers (m). `folds`: only the upper half of the picture is without a shadow. */
type Skin = { tile: number; size: number; rough: number; metal?: number; bump: number; folds?: true; paint: Painter };
const SKINS = {
  black: { tile: 0.08, size: 256, rough: 0.52, metal: 0.45, bump: 0.00008, paint: (b) => { const big = b.f(5, 5), fine = b.f(60, 60); return { dot: (i) => { set([33, 34, 36]); add(big[i] * 9 + fine[i] * 7 + b.rnd() * 6 - 8); }, over: (g) => scratches(g, b, 46, 'rgba(176,178,180,.2)', 0.22) }; } },
  steel: { tile: 0.08, size: 256, rough: 0.46, metal: 0.5, bump: 0.00008, paint: (b) => { const big = b.f(6, 6); return { dot: (i) => { set([62, 62, 63]); add(big[i] * 14 + b.rnd() * 9 - 10); }, over: (g) => scratches(g, b, 60, 'rgba(190,192,194,.22)', 0.3) }; } },
  bare: { tile: 0.08, size: 256, rough: 0.38, metal: 0.55, bump: 0.0001, paint: (b) => { const lines = b.f(3, 256), big = b.f(7, 7), spots = b.f(38, 38); return { dot: (i) => { set([134, 135, 134]); add(lines[i] * 40 - 36 + big[i] * 24 + b.rnd() * 8); to(RUST, ramp(spots[i] * 0.7 + big[i] * 0.35, 0.8, 0.95) * 0.7); }, over: (g) => scratches(g, b, 60, 'rgba(225,226,224,.25)', 0.25) }; } },
  scrap: { tile: 0.08, size: 256, rough: 0.8, metal: 0.25, bump: 0.0005, paint: (b) => { const big = b.f(6, 6), mid = b.f(19, 19), fine = b.f(64, 64); return { dot: (i) => { set([82, 76, 71]); to(RUST, ramp(big[i] * 0.6 + mid[i] * 0.5, 0.35, 0.75)); add(fine[i] * 30 - 17 + b.rnd() * 8); } }; } },
  rubber: { tile: 0.08, size: 256, rough: 0.9, bump: 0.0002, paint: (b) => { const big = b.f(5, 5), fine = b.f(90, 90); return { dot: (i) => { set([37, 35, 33]); add(fine[i] * 12 - 5); to([92, 84, 72], ramp(big[i], 0.45, 1) * 0.35); }, over: (g) => scratches(g, b, 26, 'rgba(120,112,100,.25)', 0.16) }; } },
  /** An old checked shirt. */
  cloth: { tile: 0.05, size: 256, rough: 0.97, bump: 0.0004, folds: true, paint: (b) => { const thread = woven(b, 85, [138, 134, 122], [124, 122, 114], [84, 79, 70], 0.3), fold = b.f(9, 26); return { dot: (i, x, y) => { thread(i, x, y); times(0.86 + 0.24 * fold[i]); const band = ramp(Math.abs(((x * 2 + 0.25) % 1) - 0.5), 0.3, 0.27) * 0.42, line = ramp(Math.abs(((x * 2 + 0.75) % 1) - 0.5), 0.045, 0.03) * 0.45; times(1 - 0.42 * band, 1 - 0.32 * band, 1 - 0.14 * band); times(1 - 0.16 * line, 1 - 0.4 * line, 1 - 0.48 * line); } }; } },
  burlap: { tile: 0.05, size: 256, rough: 0.98, bump: 0.0011, folds: true, paint: (b) => ({ dot: woven(b, 24, [150, 127, 90], [132, 108, 73], [54, 41, 27], 0.8) }) },
  tape: { tile: 0.08, size: 256, rough: 0.62, metal: 0.05, bump: 0.0003, folds: true, paint: (b) => { const big = b.f(6, 6), creases = b.f(26, 5), dirt = b.f(14, 14), net = Float32Array.from({ length: b.n }, (_, i) => Math.sin((i / b.n) * Math.PI * 96) * 2.2); return { dot: (i, _x, y) => { set([104, 106, 102]); add(net[i % b.n] + net[Math.floor(i / b.n)] + creases[i] * 26 + big[i] * 14 - 20 + b.rnd() * 5); to([58, 50, 41], ramp(dirt[i] * 0.6 + big[i] * 0.5, 0.6, 1) * 0.6 + 0.5 * ramp(0.035 - y, 0, 0.03)); times(covered(y)); }, over: (g) => { scratches(g, b, 20, 'rgba(40,36,30,.5)', 0.35, 1.2); scratches(g, b, 14, 'rgba(176,178,172,.4)', 0.3, 1); } }; } },
  leather: { tile: 0.08, size: 256, rough: 0.76, bump: 0.0004, paint: (b) => { const big = b.f(5, 5), skin = b.f(44, 44); return { dot: (i) => { set([98, 64, 40]); to([58, 38, 26], big[i]); add(skin[i] * 26 - 14 + b.rnd() * 5); }, over: (g) => { scratches(g, b, 60, 'rgba(32,20,13,.45)', 0.12, 1.1); scratches(g, b, 26, 'rgba(168,126,88,.3)', 0.16); } }; } },
  wood: { tile: 0.16, size: 512, rough: 0.78, bump: 0.0003, paint: (b) => { const { n } = b, wave = b.f(4, 6), rings = b.f(3, 90), pores = b.f(20, 256), grey = b.f(4, 7); return { dot: (i, x) => { const j = ((Math.floor(i / n) + Math.round(wave[i] * 0.05 * n)) % n) * n + Math.round(x * n); set([176, 141, 99]); to([128, 92, 60], rings[j]); add(pores[j] * 26 - 15); to([116, 108, 97], ramp(grey[i], 0.45, 0.95) * 0.55); }, over: (g) => scratches(g, b, 30, 'rgba(58,38,24,.35)', 0.12, 1) }; } },
  cord: { tile: 0.02, size: 64, rough: 0.95, bump: 0.0006, paint: (b) => { const dirt = b.f(3, 3); return { dot: (i, x, y) => { const lie = Math.sin(Math.PI * ((x * 3 + y) % 1)) ** 0.7, k = dirt[i]; set([48, 38, 27]); to([146 - 42 * k, 125 - 37 * k, 92 - 26 * k], lie); add(b.rnd() * 24 - 12); } }; } },
  white: { tile: 0.08, size: 256, rough: 0.6, bump: 0.0002, paint: (b) => { const big = b.f(6, 6), brush = b.f(5, 120), chips = b.f(34, 34); return { dot: (i) => { set([206, 202, 189]); add(brush[i] * 26 + big[i] * 12 - 22); to([72, 70, 67], ramp(chips[i] * 0.8 + big[i] * 0.25, 0.8, 0.88)); } }; } },
  stone: { tile: 0.08, size: 256, rough: 0.96, bump: 0.0003, paint: (b) => { const big = b.f(5, 5), grit = b.f(128, 128); return { dot: (i) => { set([128, 121, 110]); to([98, 92, 84], big[i]); add(grit[i] * 34 - 17); } }; } },
  wool: { tile: 0.08, size: 256, rough: 0.6, metal: 0.4, bump: 0.0012, paint: (b) => ({ dot: () => { set([74, 75, 76]); add(b.rnd() * 22 - 11); }, over: (g) => { const { n, rnd } = b; for (const c of ['rgba(20,20,21,.6)', 'rgba(168,170,171,.55)']) { g.strokeStyle = c; for (let i = 0; i < 620; i++) { const x = rnd() * n, y = rnd() * n, a = rnd() * 7; g.lineWidth = 0.4 + rnd() * 0.7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14, x + Math.cos(a + 1.1) * 24, y + Math.sin(a + 1.1) * 24); g.stroke(); } } } }) },
} satisfies Record<string, Skin>;
export type Stuff = keyof typeof SKINS;
const made = new Map<string, MeshStandardMaterial>();
const material = (key: string, make: () => MeshStandardMaterial) => { let m = made.get(key); if (!m) { made.set(key, (m = make())); m.name = `part ${key}`; } return m; };
let seed = 4100;
/** What this is made of. Painted the first time somebody asks. */
export const stuff = (id: Stuff): MeshStandardMaterial => material(id, () => {
  const s: Skin = SKINS[id], map = paint(s.size, 4100 + Object.keys(SKINS).indexOf(id), s.paint), m = new MeshStandardMaterial({ map, bumpMap: map, bumpScale: s.bump, roughness: s.rough, metalness: s.metal ?? 0.01 }); m.userData.lay = { tile: s.tile, folds: s.folds } satisfies Lay; return m;
});
/** Plain ones, with no picture. */
const PLAIN = {
  hole: () => new MeshStandardMaterial({ color: 0x0b0b0c, metalness: 0.3, roughness: 0.8 }), bright: () => new MeshStandardMaterial({ color: 0x8a8d92, metalness: 1, roughness: 0.32 }), brass: () => new MeshStandardMaterial({ color: '#b08f52', metalness: 0.8, roughness: 0.36 }), hull: () => new MeshStandardMaterial({ color: '#7d2b23', roughness: 0.7 }), hullGreen: () => new MeshStandardMaterial({ color: '#38502f', roughness: 0.7 }),
  /** The dot in the window, and the glass of the light, which glows more while it is on (never 0, or it would be another shader). */ dot: () => new MeshStandardMaterial({ color: '#200000', emissive: '#ff0c04', emissiveIntensity: 3, roughness: 0.6 }), lens: () => new MeshStandardMaterial({ color: '#c9d2d6', emissive: '#fff4dc', emissiveIntensity: 0.02, roughness: 0.25 }),
  blue: () => new MeshStandardMaterial({ color: '#141b2b', roughness: 0.2 }), rusty: () => new MeshStandardMaterial({ color: '#5b2f16', roughness: 0.3 }), green: () => new MeshStandardMaterial({ color: '#33512c', roughness: 0.42 }), cream: () => new MeshStandardMaterial({ color: '#c9c4b3', roughness: 0.45 }), label: () => new MeshStandardMaterial({ color: '#a59b80', roughness: 0.85 }),
};
export const plain = (id: keyof typeof PLAIN) => material(id, PLAIN[id]);
/** Coated glass: you look through it, and it shines a little blue and red at the rim. Of the same kind as the writing on the guns. */
export const glass = () => material('glass', () => {
  const map = paintTexture(64, 4300, (g, n) => { g.clearRect(0, 0, n, n); const r = g.createLinearGradient(0, 0, n, n); r.addColorStop(0, 'rgba(120,150,190,.22)'); r.addColorStop(0.35, 'rgba(90,120,150,.07)'); r.addColorStop(0.7, 'rgba(150,90,80,.06)'); r.addColorStop(1, 'rgba(190,90,70,.2)'); g.fillStyle = r; g.fillRect(0, 0, n, n); });
  return new MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.15 });
});

/** Where the picture of a coat shows bare, chipped edges: the top of it. The rest is the coat itself. */
const RIM = 0.8, FLAT = 0.74;
type Coat = { rough: number; metal: number; bump: number; base: Rgb; /** Its other tone, here and there. */ to: Rgb; /** What shows where it is worn. */ under: Rgb; /** How much of the edges is worn through, and of the flats, 0 to 1. */ edges: number; flats: number; /** Uneven tone, and marks of a brush. */ tone: number; brush: number };
const COATS = {
  /** Not a finish: what bought parts are made of. */ black: { rough: 0.5, metal: 0.4, bump: 0.00008, base: [34, 35, 37], to: [46, 46, 46], under: [112, 113, 114], edges: 0.32, flats: 0.03, tone: 10, brush: 0 },
  blue: { rough: 0.3, metal: 0.55, bump: 0.00008, base: [38, 44, 58], to: [58, 50, 48], under: [142, 143, 142], edges: 0.62, flats: 0.05, tone: 12, brush: 0 },
  steel: { rough: 0.34, metal: 0.6, bump: 0.0001, base: [128, 129, 128], to: [96, 88, 80], under: [176, 177, 175], edges: 0.5, flats: 0.1, tone: 26, brush: 26 },
  green: { rough: 0.7, metal: 0.05, bump: 0.0003, base: [62, 78, 46], to: [84, 92, 60], under: [116, 113, 106], edges: 0.42, flats: 0.09, tone: 14, brush: 20 },
  white: { rough: 0.72, metal: 0.05, bump: 0.0003, base: [188, 187, 178], to: [160, 152, 136], under: [70, 69, 67], edges: 0.42, flats: 0.1, tone: 16, brush: 20 },
  rust: { rough: 0.86, metal: 0.2, bump: 0.0006, base: [98, 57, 34], to: [138, 84, 48], under: [62, 48, 40], edges: 0.3, flats: 0.34, tone: 44, brush: 0 },
} satisfies Record<string, Coat>;
export type CoatId = keyof typeof COATS;
/** A coat over a gun's own steel, frame or wood. `even` lays the picture on. */
export const coat = (id: CoatId): MeshStandardMaterial => material(`coat ${id}`, () => {
  const c: Coat = COATS[id], map = paint(512, 4200 + Object.keys(COATS).indexOf(id), (b) => {
    const big = b.f(5, 5), mid = b.f(17, 17), fine = b.f(70, 70), brush = b.f(5, 170), chip = b.f(46, 46), rim = b.f(30, 40), e = 0.98 - c.edges * 0.72, f = 1.02 - c.flats;
    return { dot: (i, _x, y) => {
      const k = 1 - y > RIM - 0.02 ? ramp(rim[i] * 0.65 + chip[i] * 0.45, e, e + 0.08) : ramp(chip[i] * 0.75 + big[i] * 0.35, f, f + 0.06); set(c.base); to(c.to, ramp(big[i] * 0.6 + mid[i] * 0.5, 0.35, 0.95) * 0.7); add((fine[i] - 0.5) * c.tone + (brush[i] - 0.5) * c.brush + b.rnd() * 6 - 3);
      if (k > 0) { const l = (fine[i] - 0.5) * 30 + b.rnd() * 8, u = c.under; R += (u[0] + l - R) * k; G += (u[1] + l - G) * k; B += (u[2] + l - B) * k; }
    }, over: (g) => { g.save(); g.beginPath(); g.rect(0, b.n * (1 - FLAT), b.n, b.n * FLAT); g.clip(); scratches(g, b, 90, `rgba(${c.under.join()},.38)`, 0.16, 0.8); g.restore(); } };
  });
  const m = new MeshStandardMaterial({ map, bumpMap: map, bumpScale: c.bump, roughness: c.rough, metalness: c.metal }); m.userData.lay = { tile: 0.2, worn: true } satisfies Lay; return m;
});

/** How a picture goes on. `tile`: metres to one picture. `worn`: a coat, with the slanted edges of the shape on its worn strip (not on a gun's own model: that is round all over). `folds`: cloth and tape, only the half without a shadow. */
export type Lay = { tile: number; worn?: true; folds?: true };
const ROUND = ['CylinderGeometry', 'LatheGeometry', 'TorusGeometry', 'SphereGeometry'];
/** A copy of a shape with a picture laid evenly over it, whatever its size, each face on its own. `userData` of a shape: `laid` when it is right already, `upright` for a lathe round y, `deep` for a frame cut from the front. */
export function even(from: BufferGeometry, { tile, worn = false as true, folds = false as true }: Lay): BufferGeometry {
  const g = new BufferGeometry(), index = from.index, src = from.getAttribute('position'), nor = from.getAttribute('normal'), n = index ? index.count : src.count, pos = new Float32Array(n * 3), norm = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let i = 0, o = 0; i < n; i++, o += 3) { const j = index ? index.getX(i) : i; pos[o] = src.getX(j); pos[o + 1] = src.getY(j); pos[o + 2] = src.getZ(j); if (nor) { norm[o] = nor.getX(j); norm[o + 1] = nor.getY(j); norm[o + 2] = nor.getZ(j); } }
  g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(norm, 3)); g.setAttribute('uv', new BufferAttribute(uv, 2)); if (!nor) g.computeVertexNormals();
  const round = ROUND.includes(from.type), along = from.type === 'LatheGeometry' && !from.userData.upright ? 2 : 1, side = along === 2 ? 1 : 2, soft = from.type === 'RoundedBoxGeometry', deep = !!from.userData.deep, shift = (seed = (seed * 16807) % 2147483647) / 2147483647;
  const fold = (v: number) => (folds ? 1 - 0.46 * Math.abs((((v % 2) + 2) % 2) - 1) : worn ? Math.abs((((v % (2 * FLAT)) + 2 * FLAT) % (2 * FLAT)) - FLAT) : v);
  for (let i = 0; i < n; i += 3) {
    const a = i * 3, ax = pos[a], ay = pos[a + 1], az = pos[a + 2], ex = pos[a + 3] - ax, ey = pos[a + 4] - ay, ez = pos[a + 5] - az, fx = pos[a + 6] - ax, fy = pos[a + 7] - ay, fz = pos[a + 8] - az, mx = Math.abs(ey * fz - ez * fy), my = Math.abs(ez * fx - ex * fz), mz = Math.abs(ex * fy - ey * fx), L = Math.sqrt(mx * mx + my * my + mz * mz) || 1, nx = mx / L, ny = my / L, nz = mz / L;
    if (round && (along === 2 ? nz : ny) < 0.9) { // rolled off along its axis
      const r = Math.hypot(ax, pos[a + side]); let first = 0; for (let k = 0; k < 3; k++) { const o = a + k * 3; let t = Math.atan2(pos[o + side], pos[o]); if (!k) first = t; while (t - first > Math.PI) t -= Math.PI * 2; while (t - first < -Math.PI) t += Math.PI * 2; uv[(i + k) * 2] = pos[o + along] / tile + shift; uv[(i + k) * 2 + 1] = fold((t * r) / tile + 0.2); } continue;
    }
    // the bevels: along x on what was cut from the side, along z on a frame, all round on a block. The other faces are seen from the side, from above, or from the front
    const lean = soft ? Math.max(nx, ny, nz) : deep ? nz : nx, slant = worn && from.type !== 'BufferGeometry' && lean > 0.24 && lean < 0.95, v0 = slant ? RIM + 0.02 + ((lean - 0.24) / 0.71) * (0.96 - RIM) : 0;
    for (let k = 0; k < 3; k++) { const o = a + k * 3, x = pos[o], y = pos[o + 1], z = pos[o + 2]; uv[(i + k) * 2] = (slant ? z + y : nz > nx && nz > ny ? x : z) / tile + shift; uv[(i + k) * 2 + 1] = slant ? v0 : fold(ny > nx && ny >= nz ? x / tile + 0.2 : y / tile + 0.4); }
  }
  return g;
}
