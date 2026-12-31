/** "Try things out": Chris listens, looks and picks in the game itself (docs/TRY_OUT.md). Only loaded while working on the game, or with ?test in the address. */
import './tryout.css';
import type { Camera, HemisphereLight, Mesh, Object3D } from 'three';
import { speakers } from '../land/audio/device';
import type { Listener } from '../land/audio/mix';
import type { Soundscape } from '../land/audio/soundscape';
import type { Piece } from '../build/pieces';
import { Cover } from '../weather/cover';
import { createRain, type Quality } from '../weather/rainView';
import { spread, type Spot } from '../sound/rules';
import type { Stage } from '../sound/stage';
import { createBeds } from './beds';
import { flip, fresh, loudOf, restore, wayOf, type State } from './picks';
import { createTryPage } from './page';
import { choiceOf, nameOf, rowOf, ROWS, type RowId } from './rows';

/** This near the middle of the river it is on every side of you (m). */
const WIDE = 45, KEY = 'uninvited-dead:try';
export type World = {
  scene: Object3D; camera: Camera; tier: Quality; sound: Soundscape; stage: Stage; /** The middle of the river where it is nearest. */ riverBy: (at: Spot) => Spot; /** What the listener's surroundings are, as the game's own sound has them. */ here: () => Listener | null; inside: () => boolean; playing: () => boolean;
  groundAt: (x: number, z: number) => number; /** The shapes of the town, all in one. */ town: Mesh; pieces: () => readonly Piece[]; /** Your truck's cab, while you are in it. */ cab: () => Cover['cab']; wind: () => { dirX: number; dirZ: number; strength: number }; /** Where the land looks up how hard it rains and how wet it is. */ weather: { falls: number; wet: number; pools: number };
};
export function createTryOut(root: HTMLElement, w: World) {
  const kept = (): unknown => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; } };
  let s: State = restore(kept()), solo: RowId | null = null, said = '', checked = 0; const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* this browser keeps nothing: then it is for now only */ } };
  const g = w.town.geometry, cover = new Cover({ at: g.getAttribute('position').array, of: g.getIndex()!.array }), sky = (() => { let l: HemisphereLight | null = null; w.scene.traverse((o) => { if ((o as HemisphereLight).isHemisphereLight && !l) l = o as HemisphereLight; }); return l as HemisphereLight | null; })();
  const rain = createRain({ scene: w.scene, tier: w.tier, groundAt: w.groundAt, cover, sky: () => sky, wind: w.wind }), ctx = speakers(), flow = ctx && w.sound.output ? w.stage.voice({ x: 0, y: 0, z: 0 }, w.sound.output, { round: 1, bare: true }) : null, beds = ctx && w.sound.output ? createBeds(ctx, w.sound.output, undefined, flow?.in) : null;
  const label = document.createElement('div'); label.id = 'trying'; label.hidden = true; label.setAttribute('role', 'status'); document.body.append(label); let shown = 0;
  /** Makes the game do what is switched on. */
  const apply = (id: RowId) => {
    const way = wayOf(s, id), c = choiceOf(rowOf(id), way);
    if (id === 'rainLook') rain.set(c?.look ?? null);
    else if (id === 'rainGround') return; // `update` looks it up
    else if (id === 'birds') w.sound.level('birds', way === 'off' ? 0 : 1);
    else if (id === 'owl') { w.sound.level('owl', way === 'off' ? 0 : 1); w.sound.owls(c?.owls === 'often'); }
    else { if (id === 'crickets') w.sound.level('night', way === 'now' ? 1 : 0); beds?.set(id, way, (why) => { said = why; page.show(); }); }
  };
  const turn = (id: RowId, way: string) => { if (way === 'now') delete s.on[id]; else s.on[id] = way; save(); apply(id); };
  const tell = () => { const id = s.pin; if (!id) { label.hidden = true; return; } const r = rowOf(id); label.textContent = `${r.id === 'rainLook' || r.id === 'rainSound' ? `Rain, ${r.name.toLowerCase()}` : r.name}: ${nameOf(r, wayOf(s, id))}`; label.hidden = false; shown = 5; };
  const page = createTryPage(root, {
    get state() { return s; },
    play(id, way) { said = ''; solo = id === 'rainLook' || id === 'rainGround' || way === 'off' || (way === 'now' && rowOf(id).none) ? null : id; turn(id, way); if (id === 'owl' && way !== 'off') w.sound.hoot(); },
    loud(id, k) { s.loud[id] = k; save(); }, pin(id) { s.pin = id; save(); }, pick(id, way, why) { if (way === null) delete s.picked[id]; else s.picked[id] = { way, ...(why ? { why } : {}) }; save(); },
    clear() { const pin = s.pin; s = { ...fresh(), pin }; solo = null; save(); for (const r of ROWS) apply(r.id); },
    cost() { const { share, fps } = rain.keeper; return rain.rain.falls ? `The rain takes ${rain.cost.toFixed(1)} ms of the 16 a smooth frame has, for ${rain.drops} drops. ${Math.round(fps)} frames a second.${share < 1 ? ` It is down to ${Math.round(share * 100)}% so the game stays smooth.` : ''}` : 'No rain, no cost.'; },
    said: () => said,
  });
  window.addEventListener('keydown', (e) => { const by = e.code === 'BracketRight' ? 1 : e.code === 'BracketLeft' ? -1 : 0; if (!by || !s.pin || e.repeat || e.ctrlKey || e.metaKey || !w.playing()) return; e.preventDefault(); turn(s.pin, flip(s, s.pin, by)); tell(); });
  for (const r of ROWS) if (s.on[r.id]) apply(r.id);
  return {
    show: page.show, rain, cover, beds, get state() { return s; }, turn,
    /** Every frame, after the game's own sound. `dt`: the game's time, still when the menu is up. */
    update(dt: number, real: number) {
      const playing = w.playing(); if (playing) solo = null; if ((checked -= real) <= 0) { checked = 0.7; if (rain.rain.falls || s.on.rainLook) cover.built(w.pieces()); }
      cover.cab = w.cab(); rain.update(w.camera, dt, real);
      const g = choiceOf(rowOf('rainGround'), wayOf(s, 'rainGround'))?.ground, k = s.on.rainLook || rain.rain.falls ? Math.min(1, rain.rain.wet * 1.3) : 1; w.weather.falls = rain.rain.falls; w.weather.wet = g ? g.wet * k : 0; w.weather.pools = g ? g.pools * k : 0;
      const l = w.here(); if (l && s.on.river) flow?.move(w.riverBy(l.pos), !playing && solo === 'river' ? 1 : spread(l.riverDistance, WIDE)); if (l) beds?.update({ ...l, inside: w.inside() }, (id) => loudOf(s, id), playing ? null : solo, s.on.rainLook ? rain.rain.falls : null); w.sound.level('all', !playing && solo && solo !== 'birds' && solo !== 'owl' ? 0.12 : 1);
      if (shown > 0 && (shown -= real) <= 0 && !s.pin) label.hidden = true; label.classList.toggle('rest', shown <= 0);
    },
  };
}
export type TryOut = ReturnType<typeof createTryOut>;

/** The mod menu's two parts: the cheats, and this. */
export function halves(root: HTMLElement, cheats: HTMLElement, mine: HTMLElement, showCheats: () => void, showMine: () => void) {
  const bar = document.createElement('div'); bar.className = 'halves'; root.prepend(bar); let at = 0;
  const all = ['Cheats', 'Try things out'].map((name, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.addEventListener('click', () => { at = i; show(); }); bar.append(b); return b; });
  const show = () => { all.forEach((b, i) => { b.classList.toggle('on', i === at); b.setAttribute('aria-pressed', String(i === at)); }); cheats.hidden = at !== 0; mine.hidden = at !== 1; (at ? showMine : showCheats)(); };
  return { show };
}
