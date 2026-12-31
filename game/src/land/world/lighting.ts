import { NEUTRAL_GRADE, mixGradeInto, type Grade, type RGB } from '../render/grade';
import type { Vec3 } from '../util/vec';
import { elevationDeg } from './clock';

/**
 * Everything the sky, the lights, the exposure and the fog need for one moment of the day. Its `grade` is shared: every
 * `lightingAt` call writes the same object (no allocation per frame), so copy it (the sky eases a copy) to keep it.
 */
export type LightState = { key: 'sun' | 'moon'; keyDir: Vec3; keyColor: string; keyIntensity: number; skyColor: string; groundColor: string;
  hemiIntensity: number; exposure: number; fogColor: string; fogDensity: number; stars: number; mist: number; grade: Grade; /** What the sky is made of (shared, like `grade`). */ air: Air };

/** One row of the lighting table. `moon` rows scale `keyI` by how lit the moon is. */
type Row = { elev: number; key: string; keyI: number; moon: boolean; sky: string; ground: string; hemi: number; exposure: number; fog: string; stars: number };
/**
 * Moonlight: blue with little red (it was #9db4ff). After sunset the key is the only light carrying red (the ambient is deep
 * blue), so a redder moon lit warm-coloured things in full while the ground stayed dark.
 */
const MOON_COLOR = '#8ea3e4';
const row = (elev: number, key: string, keyI: number, sky: string, ground: string, hemi: number, exposure: number, fog: string, stars: number): Row =>
  ({ elev, key, keyI, moon: key === MOON_COLOR, sky, ground, hemi, exposure, fog, stars });

/**
 * The lighting table, keyed by sun elevation (degrees). The exposures are for the Valley's Neutral tone mapping, which keeps
 * the scene's own contrast: night needs about twice AgX's exposure to stay readable, and the low sun a little more to glow.
 * Uninvited Dead: the low sun is gold here, not orange (it was #ff8c50 at 0): these woods are nearly all evergreens, and it turned them rust red.
 */
const TABLE: Row[] = [
  row(-18, MOON_COLOR, 0.25, '#1f2a40', '#0e1016', 0.35, 4.2, '#1c222f', 1),
  row(-8, MOON_COLOR, 0.2, '#303c58', '#15171d', 0.4, 3.5, '#2b3245', 0.7),
  row(-3, '#ffb38c', 0.1, '#6f7fb0', '#3a3030', 0.5, 2.3, '#8a8aa8', 0.15),
  row(0, '#ffb07c', 0.7, '#9fb0d0', '#5a4a3a', 0.55, 1.7, '#d8a888', 0),
  row(5, '#ffc896', 1.6, '#b8c8e0', '#5a4a34', 0.5, 1.4, '#e4c8a8', 0),
  row(15, '#ffe0b8', 2.4, '#c8daf0', '#56483a', 0.45, 1.1, '#c8d4dc', 0),
  row(40, '#fff4e5', 3.0, '#cfe3ff', '#5a4a30', 0.4, 1.0, '#b9c8cf', 0),
  row(65, '#fff4e5', 3.0, '#cfe3ff', '#5a4a30', 0.4, 1.0, '#b9c8cf', 0),
];
/**
 * The colour grade, one per TABLE row (same elevations): night lifted and desaturated (moonlight reads blue-grey, not as a
 * dark day: the exposures above came up a little to keep the meadows readable under it); the low sun warm; by day a little
 * contrast and vibrance, with the blacks lifted a touch warm so the shade under the sky's blue light is not cold.
 */
const grade = (warmth: number, lift: RGB, gain: RGB, contrast: number, saturation: number, vibrance: number): Grade =>
  ({ ...NEUTRAL_GRADE, warmth, lift, gain, contrast, saturation, vibrance, vignette: 0.15 });
const GRADES: Grade[] = [
  grade(0.25, [0.025, 0.027, 0.032], [1, 1, 1], 1.02, 0.7, 0),
  grade(0.2, [0.02, 0.022, 0.027], [1, 1, 1], 1.02, 0.75, 0),
  grade(0.1, [0.012, 0.012, 0.016], [1, 1, 1], 1.03, 0.85, 0.05),
  grade(0.15, [0.008, 0.006, 0.006], [1.02, 1, 0.97], 1.04, 0.95, 0.1),
  grade(0.2, [0.006, 0.004, 0.004], [1.03, 1.01, 0.96], 1.05, 1.0, 0.1),
  grade(0.08, [0.008, 0.004, 0.002], [1.01, 1, 0.99], 1.04, 1.0, 0.12),
  grade(0, [0.01, 0.005, 0], [1, 1, 1], 1.04, 1.0, 0.12),
  grade(0, [0.01, 0.005, 0], [1, 1, 1], 1.04, 1.0, 0.12),
];
/** The grade every `lightingAt` returns, written in place (its own arrays: the rows share NEUTRAL_GRADE's gamma). */
const scratchGrade: Grade = { ...NEUTRAL_GRADE, lift: [0, 0, 0], gamma: [1, 1, 1], gain: [1, 1, 1] };
/** Below this sun elevation the moon takes over as the key light. */
const MOON_BELOW = -3;
/** Clear-air haze density per metre (the fog squares distance × density), and the extra the dawn mist adds. */
const FOG_DENSITY = 0.00032, MIST_DENSITY = 0.00016;

/**
 * Uninvited Dead: the air after the outbreak, and what it does to the light. `key` (the sun and the moon), `hemi` (the light of the sky), `exposure`,
 * `saturation`, `vibrance`, `contrast` and `haze` are times what the tables above say: 1 everywhere is the valley this began as, on a fine day.
 * `cool`: what everything that is not red or orange keeps of its colour. The rest is the sky itself (`sky.ts`): how much cloud and how solid,
 * how milky and how blue the air, how far its colour goes to that of smoke, how bright it is, and how much of the stars the cloud hides.
 */
export type Air = { key: number; hemi: number; exposure: number; saturation: number; vibrance: number; contrast: number; cool: number; haze: number;
  clouds: number; solid: number; milk: number; blue: number; smoke: number; dim: number; veil: number };
/** Chris: "make this place less bright because a zombie outbreak happened". Two skies, and the days drift between them (`gloom`): broken cloud with a little sun, and low cloud with the smoke of fires nobody puts out. */
export const BROKEN: Air = { key: 0.78, hemi: 1.9, exposure: 0.95, saturation: 0.84, vibrance: 0.3, contrast: 1.05, cool: 0.66, haze: 2, clouds: 0.62, solid: 0.6, milk: 7, blue: 1.2, smoke: 0.62, dim: 0.5, veil: 0.2 };
export const CLOSED: Air = { key: 0.5, hemi: 2.8, exposure: 1, saturation: 0.78, vibrance: 0.3, contrast: 1.07, cool: 0.64, haze: 4, clouds: 0.86, solid: 0.8, milk: 6, blue: 1.6, smoke: 0.82, dim: 0.28, veil: 0.8 };
/** In the woods by day your eyes get used to the shade: how much more of the sky's light reaches the ground there, and how much further they open. */
export const SHADE = { sky: 1.3, eyes: 0.26 };
/** `deep`: 0 out in the open to 1 deep in the woods. Early, late and at night nothing changes: the dark stays dark. */
export function shaded(state: LightState, sun: Vec3, deep: number): LightState { const k = deep * smooth(8, 24, elevationDeg(sun)); state.hemiIntensity *= 1 + SHADE.sky * k; state.exposure *= 1 + SHADE.eyes * k; return state; }
const AIRS = Object.keys(BROKEN) as (keyof Air)[], scratchAir: Air = { ...CLOSED };
/** Hours from one turn of the weather to the next. */
const TURN = 10;
/** How heavy the sky hangs, from 0 (`BROKEN`) to 1 (`CLOSED`), `hours` into the valley's time. The first day is a dark one; after that, more dark ones than light. */
export function gloom(hours: number): number {
  const at = (i: number) => { const r = Math.sin(i * 127.1 + 3) * 43758.5453; return i < 2 ? 0.92 : 0.2 + 0.8 * (r - Math.floor(r)); };
  const k = Math.max(0, hours) / TURN, i = Math.floor(k);
  return lerp(at(i), at(i + 1), smooth(0, 1, k - i));
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Each table colour parsed once, at load, so `lightingAt` never parses strings per call. */
const RGB = new Map<string, number[]>();
const parse = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
for (const r of TABLE) for (const c of [r.key, r.sky, r.ground, r.fog]) RGB.set(c, parse(c));
const hex = (c: string) => RGB.get(c) ?? parse(c);
const mixHex = (a: string, b: string, t: number) => {
  const x = hex(a), y = hex(b);
  return '#' + x.map((v, i) => Math.round(lerp(v, y[i], t)).toString(16).padStart(2, '0')).join('');
};
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** A bell curve centred on `c` with width `w`. */
const bell = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));

const damp = (g: Grade, a: Air): Grade => { g.saturation *= a.saturation; g.vibrance *= a.vibrance; g.cool = a.cool; g.contrast *= a.contrast; return g; };

/** How much light the moon gives: fading in across the horizon (−2° to 4°), 0.3 for a new moon up to 1 when full. */
export const moonLit = (moon: Vec3, phase: number) => smooth(-2, 4, elevationDeg(moon)) * (0.3 + 0.7 * (1 - Math.abs(phase - 0.5) * 2));

/**
 * The light at `hour` with the sun and moon at `sun` and `moon` (unit vectors) and the moon at `phase`:
 * the table above interpolated by sun elevation, the sun's key fading out across the horizon (−1° to 1°), the key on the moon below −3° (its intensity dipping to 0 at the switch so the flip is invisible), and the dawn mist (3:30 to 8:00, peaking at 5:30).
 */
export function lightingAt(hour: number, sun: Vec3, moon: Vec3, phase: number, heavy = 1): LightState {
  const air = scratchAir;
  for (const k of AIRS) air[k] = lerp(BROKEN[k], CLOSED[k], heavy);
  const elev = elevationDeg(sun), lit = moonLit(moon, phase);
  let i = 0;
  while (i < TABLE.length - 2 && elev > TABLE[i + 1].elev) i++;
  const a = TABLE[i], b = TABLE[i + 1], t = Math.min(1, Math.max(0, (elev - a.elev) / (b.elev - a.elev)));
  const keyI = (r: Row) => r.keyI * (r.moon ? lit : 1);
  const moonKey = elev < MOON_BELOW;
  // the sun's key fades out as it crosses the horizon (−1° to 1°): below it, it would still light upright surfaces
  // from under the ground, though the ground itself and the backdrop's ridges say it has set
  const sunUp = moonKey ? 1 : smooth(-1, 1, elev);
  // the mist rolls in and out at the edges of its window instead of popping
  const mist = hour > 3.5 && hour < 8 ? bell(hour, 5.5, 1.5) * smooth(3.5, 4, hour) * (1 - smooth(7.5, 8, hour)) : 0;
  return {
    key: moonKey ? 'moon' : 'sun',
    keyDir: moonKey ? moon : sun,
    keyColor: moonKey ? MOON_COLOR : mixHex(a.key, b.key, t),
    keyIntensity: lerp(keyI(a), keyI(b), t) * smooth(0, 1.5, Math.abs(elev - MOON_BELOW)) * sunUp * air.key,
    skyColor: mixHex(a.sky, b.sky, t),
    groundColor: mixHex(a.ground, b.ground, t),
    hemiIntensity: lerp(a.hemi, b.hemi, t) * (moonKey ? 1 : air.hemi),
    exposure: lerp(a.exposure, b.exposure, t) * air.exposure,
    fogColor: mixHex(a.fog, b.fog, t),
    fogDensity: FOG_DENSITY * air.haze + MIST_DENSITY * mist,
    stars: lerp(a.stars, b.stars, t),
    mist,
    grade: damp(mixGradeInto(scratchGrade, GRADES[i], GRADES[i + 1], t), air),
    air,
  };
}
