/** The tracing page: the survey's outlines over the aerial photo, to put right by hand. Only served while working on the game (`vite.config.ts`). The rules are in `world/traced.ts`. */
import { pointInPolygon } from '../land/valley/geom';
import { unpack, unzip } from '../land/valley/real';
import { SAMPLE, gridOf, type Pt, type Road } from '../land/valley/types';
import { OPEN_AT as CONCRETE_OPEN } from '../world/open';
import concrete from '../world/places.json';
import rockport from '../world/rockport.json';
import { OPEN_AT as ROCKPORT_OPEN } from '../world/rockport';
import { TOWNS, placeOf } from '../world/places';
import { TOWN_LOTS } from '../world/frontage';
import { plotOf, sidesOf, wound } from '../world/plots';
import { KINDS, NEW, readTraced, squared, wrong, type Kind, type Roof, type Traced, type TracedFile } from '../world/traced';

type One = { id: number; p: Pt[]; kind: Kind; floors?: number; roof?: Roof; /** Which wall, from its first corner. */ front: number | null; doors: number[]; inside: boolean; landmark: string; ok: boolean; gone: boolean };
const town = placeOf(new URLSearchParams(location.search).get('town')), north = town === 'rockport';
const data = north ? rockport : concrete, OPEN_AT = north ? ROCKPORT_OPEN : CONCRETE_OPEN;
const DRAFT = north ? 'uninvited-dead:trace:rockport' : 'uninvited-dead:trace', FILE = north ? '/trace-data/file/rockport' : '/trace-data/file';
const $ = <T extends HTMLElement = HTMLButtonElement>(id: string) => document.getElementById(id) as T;
const pts = (l: number[][]): Pt[] => l.map(([x, z]) => ({ x, z })), r1 = (v: number) => Math.round(v * 100) / 100;
const ROADS: Road[] = data.roads.map((r) => ({ name: '', kind: r.kind as 'paved' | 'gravel', half: r.half, paint: r.paint, points: pts(r.points) }));
const FIRST = data.buildings.map((b) => ({ kind: b.kind as Kind, low: b.low, high: b.high, p: wound(pts(b.points)) }));
const LOCKED = new Set(OPEN_AT.map((o) => FIRST.findIndex((b) => pointInPolygon(o, b.p))));
const outlines = FIRST.map((b) => b.p), GUESS = FIRST.map((b, i) => plotOf({ ...b, points: b.p }, i, ROADS, outlines.filter((_, k) => k !== i)).front);
const fresh = (id: number): One => ({ id, p: FIRST[id]?.p.map((q) => ({ ...q })) ?? [], kind: FIRST[id]?.kind ?? 'house', front: null, doors: [], inside: false, landmark: '', ok: false, gone: false });

let heights: Float32Array | null = null; const GRID = gridOf(TOWNS[town].size);
const ground = (q: Pt) => { const i = (v: number) => Math.min(GRID - 1, Math.max(0, Math.round(v / SAMPLE + (GRID - 1) / 2))); return heights![i(q.z) * GRID + i(q.x)]; };
const mid = (p: Pt[], i: number): [number, number] => { const a = p[i], b = p[(i + 1) % p.length]; return [r1((a.x + b.x) / 2), r1((a.z + b.z) / 2)]; };
const wallAt = (p: Pt[], [x, z]: [number, number]) => p.reduce((best, _, i) => { const [a, b] = mid(p, i), [c, d] = mid(p, best); return Math.hypot(a - x, b - z) < Math.hypot(c - x, d - z) ? i : best; }, 0);

/** Only what is different from the survey. */
const pack = (): TracedFile => ({ v: 1, buildings: [...all.values()].flatMap((o): Traced[] => {
  const b = FIRST[o.id], t: Traced = { id: o.id }, moved = !b || o.p.length !== b.p.length || o.p.some((q, i) => Math.hypot(q.x - b.p[i].x, q.z - b.p[i].z) > 0.02);
  if (o.gone) return b ? [{ id: o.id, gone: true, ...(o.ok && { ok: true as const }) }] : [];
  if (moved) { const g = o.p.map(ground); Object.assign(t, { points: o.p.map((q) => [r1(q.x), r1(q.z)]), low: r1(Math.min(...g)), high: r1(Math.max(...g)) }); }
  if (!b || o.kind !== b.kind) t.kind = o.kind;
  if (o.floors) t.floors = o.floors; if (o.roof) t.roof = o.roof; if (o.front !== null) t.front = mid(o.p, o.front); if (o.doors.length) t.doors = o.doors.map((i) => mid(o.p, i));
  if (o.inside) t.inside = true; if (o.landmark.trim()) t.landmark = o.landmark.trim(); if (o.ok) t.ok = true;
  return Object.keys(t).length > 1 ? [t] : [];
}) });
const unpackAll = (f: TracedFile) => { all = new Map(FIRST.map((_, i) => [i, fresh(i)])); for (const t of f.buildings) { const o = fresh(t.id); if (t.points) o.p = wound(pts(t.points)); if (!o.p.length) continue; Object.assign(o, { kind: t.kind ?? o.kind, floors: t.floors, roof: t.roof, front: t.front ? wallAt(o.p, t.front) : null, doors: (t.doors ?? []).map((d) => wallAt(o.p, d)), inside: !!t.inside, landmark: t.landmark ?? '', ok: !!t.ok, gone: !!t.gone }); all.set(t.id, o); } };

let all = new Map<number, One>(), pick = -1, saved = '', undo: string[] = [], redo: string[] = [], pen: Pt[] | null = null, door: 'front' | 'more' | null = null;
let show = { photo: true, roads: true, old: false }, at = north ? { x: 40, z: -45, k: 2 } : { x: -40, z: 140, k: 3 }, mouse: Pt = { x: 0, z: 0 }, hot: { corner?: number; edge?: number } | null = null;
const cv = document.querySelector('canvas')!, g = cv.getContext('2d')!, PANEL = 310;
const X = (x: number) => (x - at.x) * at.k + (innerWidth + PANEL) / 2, Y = (z: number) => (z - at.z) * at.k + innerHeight / 2, back = (px: number, py: number): Pt => ({ x: (px - (innerWidth + PANEL) / 2) / at.k + at.x, z: (py - innerHeight / 2) / at.k + at.z });
const sel = () => all.get(pick) ?? null, locked = () => LOCKED.has(pick), text = () => JSON.stringify(pack());
const problem = (o: One) => { if (o.gone) return null; const others = [...all.values()].filter((q) => q !== o && !q.gone).map((q) => q.p), now = wrong(o.p, ROADS, others); return now && FIRST[o.id] && now === wrong(FIRST[o.id].p, ROADS, others) ? null : now; }; // as the survey had it: not Chris's doing
const say = (t: string, how = '') => { $('say').textContent = t; $('say').className = how; };

const photo = Array.from({ length: 16 }, (_, i) => { const m = new Image(), c = i % 4, r = (i - c) / 4; m.onload = () => paint(); m.onerror = () => { if (!i) say(`No photo yet. Run python tools/trace/photo.py ${town}`, 'bad'); }; m.src = `/trace-data/photo/${north ? 'rockport/' : ''}${c}_${r}.jpg`; return { m, x: -800 + c * 400, z: -800 + r * 400 }; });
const path = (p: Pt[], shut = true) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(X(q.x), Y(q.z)) : g.moveTo(X(q.x), Y(q.z)))); if (shut) g.closePath(); };
let asked = 0; const paint = () => { asked ||= requestAnimationFrame(() => { asked = 0; draw(); }); };
function draw() {
  const d = Math.min(2, devicePixelRatio); if (cv.width !== Math.round(innerWidth * d) || cv.height !== Math.round(innerHeight * d)) { cv.width = Math.round(innerWidth * d); cv.height = Math.round(innerHeight * d); }
  g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#0d1213'; g.fillRect(0, 0, innerWidth, innerHeight); g.imageSmoothingQuality = 'high'; g.lineJoin = 'round';
  if (show.photo) for (const { m, x, z } of photo) if (m.complete && m.naturalWidth) g.drawImage(m, X(x), Y(z), 400 * at.k + 0.6, 400 * at.k + 0.6);
  if (show.roads) {
    for (const lot of TOWN_LOTS[town]) { path(lot); g.fillStyle = '#ffd59050'; g.fill(); }
    for (const r of ROADS) { path(r.points, false); g.lineWidth = r.half * 2 * at.k; g.strokeStyle = r.kind === 'paved' ? '#9fc3ff50' : '#ffd59050'; g.stroke(); }
  }
  if (show.old) for (const b of FIRST) { path(b.p); g.lineWidth = 1.5; g.strokeStyle = '#ff5fd0'; g.setLineDash([5, 4]); g.stroke(); g.setLineDash([]); }
  for (const o of all.values()) {
    if (o.gone && o.id !== pick) continue;
    path(o.p); g.fillStyle = o.gone ? '#ff705020' : o.id === pick ? '#f0a07130' : o.ok ? '#8fd07a28' : '#ffe08a20'; g.fill(); g.lineWidth = o.id === pick ? 2.5 : 1.8; g.strokeStyle = o.gone ? '#ff7050' : o.id === pick ? '#ffb07f' : o.ok ? '#9be084' : '#ffe08a'; g.stroke();
    if (at.k > 2.2) { const f = o.front ?? GUESS[o.id] ?? -1; [f, ...o.doors].forEach((w, i) => { if (w < 0 || w >= o.p.length) return; const s = sidesOf(o.p)[w], c = { x: (s.a.x + s.c.x) / 2, z: (s.a.z + s.c.z) / 2 }; g.beginPath(); g.moveTo(X(c.x - s.ux * 0.7), Y(c.z - s.uz * 0.7)); g.lineTo(X(c.x + s.ux * 0.7), Y(c.z + s.uz * 0.7)); g.lineTo(X(c.x - s.uz * 1.3), Y(c.z + s.ux * 1.3)); g.closePath(); g.fillStyle = i ? '#8fc7ff' : o.front === null ? '#ffffff70' : '#fff'; g.fill(); }); }
    if (o.landmark || LOCKED.has(o.id)) { const c = o.p.reduce((s, q) => ({ x: s.x + q.x / o.p.length, z: s.z + q.z / o.p.length }), { x: 0, z: 0 }); g.font = '600 13px "Segoe UI", Arial'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#000b'; const t = o.landmark || 'Open inside'; g.strokeText(t, X(c.x), Y(c.z)); g.fillStyle = '#fff'; g.fillText(t, X(c.x), Y(c.z)); }
  }
  const o = sel();
  if (o && !o.gone && !locked() && !door) o.p.forEach((q, i) => {
    const [mx, mz] = mid(o.p, i); g.lineWidth = 1.5; g.strokeStyle = '#0d1113';
    g.beginPath(); g.arc(X(mx), Y(mz), hot?.edge === i ? 6 : 3.5, 0, 7); g.fillStyle = '#ffb07f'; g.fill(); g.stroke(); g.beginPath(); g.arc(X(q.x), Y(q.z), hot?.corner === i ? 8.5 : 6, 0, 7); g.fillStyle = '#fff'; g.fill(); g.stroke();
  });
  if (o && door && hot?.edge !== undefined) { const a = o.p[hot.edge], b = o.p[(hot.edge + 1) % o.p.length]; g.beginPath(); g.moveTo(X(a.x), Y(a.z)); g.lineTo(X(b.x), Y(b.z)); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(); }
  if (pen) { path([...pen, mouse], pen.length > 1); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); for (const q of pen) { g.beginPath(); g.arc(X(q.x), Y(q.z), 5, 0, 7); g.fillStyle = '#fff'; g.fill(); } }
}

const panel = () => {
  const list = [...all.values()], done = list.filter((o) => o.ok).length, o = sel(), no = !o || locked() || o.gone;
  $<HTMLProgressElement>('bar').value = done / list.length; $('count').textContent = `${done} of ${list.length} checked${text() === saved ? '' : '. Changes not saved yet'}`;
  $('undo').disabled = !undo.length; $('redo').disabled = !redo.length; $('save').disabled = text() === saved || !heights;
  $('one').hidden = !o; if (o) {
    $('name').textContent = o.id >= NEW ? `New building ${o.id - NEW + 1}` : `Building ${o.id}`; $('wrong').textContent = o.gone ? 'Deleted. Put back brings it back.' : locked() ? 'You can already go inside this one, so its shape stays as it is.' : problem(o) ?? '';
    for (const id of ['kind', 'floors', 'roof', 'front', 'more', 'square', 'gone']) $<HTMLSelectElement>(id).disabled = no;
    $<HTMLSelectElement>('kind').value = o.kind; $<HTMLSelectElement>('floors').value = String(o.floors ?? ''); $<HTMLSelectElement>('roof').value = o.roof ?? ''; $<HTMLInputElement>('inside').checked = o.inside || locked(); $<HTMLInputElement>('inside').disabled = no; if (document.activeElement !== $('landmark')) $<HTMLInputElement>('landmark').value = o.landmark;
    ($('roof').querySelector('[value=gable]') as HTMLOptionElement).disabled = o.p.length !== 4; $('reset').disabled = o.id >= NEW; $('ok').textContent = o.ok ? 'Next one' : 'Looks right, next one';
  }
  for (const k of ['photo', 'roads', 'old'] as const) $(k).classList.toggle('on', show[k]); $('new').classList.toggle('on', !!pen); $('front').classList.toggle('on', door === 'front'); $('more').classList.toggle('on', door === 'more');
  const h = pen ? 'Click each corner. Enter or the first corner finishes it. Hold Alt for a free angle.' : door ? `Click the wall the ${door === 'front' ? 'front door is' : 'other doors are'} in. Esc when done.` : ''; $('hint').hidden = !h; $('hint').textContent = h;
  cv.className = pen ? 'pen' : hot ? 'dot' : ''; paint();
};
const keep = () => { undo.push(text()); if (undo.length > 200) undo.shift(); redo = []; };
const changed = () => { try { localStorage.setItem(DRAFT, text()); } catch { /* no storage: Save still works */ } panel(); };
const step = (from: string[], to: string[]) => { const s = from.pop(); if (s === undefined) return; to.push(text()); unpackAll(JSON.parse(s)); if (!all.has(pick)) pick = -1; changed(); };
const edit = (f: (o: One) => void, free = false) => { const o = sel(); if (!o || (!free && locked())) return; keep(); f(o); changed(); };
const choose = (id: number) => { pick = id; door = null; hot = null; panel(); };
const goTo = (o: One) => { at = { x: o.p.reduce((s, q) => s + q.x, 0) / o.p.length, z: o.p.reduce((s, q) => s + q.z, 0) / o.p.length, k: Math.max(at.k, 9) }; choose(o.id); };
/** The nearest one not looked at yet, so you work your way along the street. */
const next = () => { const c = sel()?.p[0] ?? { x: at.x, z: at.z }, left = [...all.values()].filter((o) => !o.ok && !o.gone && o.id !== pick); if (!left.length) return say('Every building is checked.', 'good'); goTo(left.reduce((a, b) => (Math.hypot(a.p[0].x - c.x, a.p[0].z - c.z) <= Math.hypot(b.p[0].x - c.x, b.p[0].z - c.z) ? a : b))); };
const dropCorner = (i: number) => edit((o) => { if (o.p.length < 4) return say('It needs three corners or more', 'bad'); const n = o.p.length, was = (i + n - 1) % n, fix = (w: number) => { const v = w === i ? was : w; return v > i ? v - 1 : v; }; o.p.splice(i, 1); if (o.front !== null) o.front = fix(o.front); o.doors = [...new Set(o.doors.map(fix))]; if (o.roof === 'gable' && o.p.length !== 4) o.roof = undefined; });
const addCorner = (o: One, i: number, q: Pt) => { const fix = (w: number) => (w > i ? w + 1 : w); o.p.splice(i + 1, 0, q); if (o.front !== null) o.front = fix(o.front); o.doors = o.doors.map(fix); if (o.roof === 'gable') o.roof = undefined; };
const finish = () => {
  if (!pen) return; const p = pen; pen = null; if (p.length < 3) return panel();
  keep(); const id = Math.max(NEW - 1, ...all.keys()) + 1; all.set(id, { ...fresh(id), p: wound(p), kind: 'house' }); pick = id; changed();
};
/** In line with the last wall, or square to it, unless Alt is held. */
const straight = (q: Pt, free: boolean): Pt => {
  if (!pen || pen.length < 2 || free) return q;
  const a = pen[pen.length - 2], b = pen[pen.length - 1], t = Math.atan2(b.z - a.z, b.x - a.x), L = Math.hypot(q.x - b.x, q.z - b.z), w = Math.atan2(q.z - b.z, q.x - b.x), n = t + Math.round((w - t) / (Math.PI / 2)) * (Math.PI / 2);
  return Math.abs(w - n) < 0.21 ? { x: b.x + Math.cos(n) * L, z: b.z + Math.sin(n) * L } : q;
};
const save = async () => {
  const bad = [...all.values()].filter((o) => { const b = FIRST[o.id]; return !b || o.p.length !== b.p.length || o.p.some((q, i) => q.x !== b.p[i].x || q.z !== b.p[i].z); }).map((o) => ({ o, why: problem(o) })).filter((b) => b.why);
  if (bad.length) { goTo(bad[0].o); return say(`Not saved. ${bad.length === 1 ? 'One building needs' : `${bad.length} buildings need`} fixing first: this one. ${bad[0].why}.`, 'bad'); }
  const t = text();
  try { const r = await fetch(FILE, { method: 'POST', headers: { 'content-type': 'application/json' }, body: t }); if (!r.ok) throw new Error(await r.text()); saved = t; try { localStorage.removeItem(DRAFT); } catch { /* nothing kept */ } say('Saved. The game has it the next time it loads.', 'good'); } catch (e) { say(`Not saved: ${(e as Error).message}. Your changes are still here.`, 'bad'); }
  panel();
};

const find = (q: Pt) => { const o = sel(); hot = null; if (!o || locked() || o.gone) return; const d = (a: number, b: number) => Math.hypot(X(a) - X(q.x), Y(b) - Y(q.z));
  if (door) { let best = 14; sidesOf(o.p).forEach((s, i) => { const t = Math.min(s.L, Math.max(0, (q.x - s.a.x) * s.ux + (q.z - s.a.z) * s.uz)), e = d(s.a.x + s.ux * t, s.a.z + s.uz * t); if (e < best) { best = e; hot = { edge: i }; } }); return; }
  let best = 11; o.p.forEach((c, i) => { const e = d(c.x, c.z); if (e < best) { best = e; hot = { corner: i }; } }); if (!hot) o.p.forEach((_, i) => { const e = d(...mid(o.p, i)); if (e < 9) hot = { edge: i }; }); };
let drag: { what: 'map' | 'corner' | 'all'; i: number; from: Pt; px: number; py: number; moved: boolean; before: string } | null = null;
cv.addEventListener('pointerdown', (e) => {
  (document.activeElement as HTMLElement | null)?.blur(); cv.setPointerCapture(e.pointerId); const q = back(e.clientX, e.clientY), o = sel(); find(q);
  if (e.button === 2) { if (hot?.corner !== undefined) dropCorner(hot.corner); return; }
  const base = { from: q, px: e.clientX, py: e.clientY, moved: false, before: text() };
  if (e.button === 1 || pen) { drag = { ...base, what: 'map', i: 0 }; return; }
  if (door && o && hot?.edge !== undefined) { const w = hot.edge; edit((b) => { if (door === 'front') { b.front = w; b.doors = b.doors.filter((k) => k !== w); door = null; } else if (b.doors.includes(w)) b.doors = b.doors.filter((k) => k !== w); else if (w !== (b.front ?? GUESS[b.id])) b.doors.push(w); }); return; }
  if (o && hot?.corner !== undefined) drag = { ...base, what: 'corner', i: hot.corner }; else if (o && hot?.edge !== undefined) { undo.push(base.before); redo = []; addCorner(o, hot.edge, q); drag = { ...base, what: 'corner', i: hot.edge + 1, before: '' }; hot = { corner: hot.edge + 1 }; panel(); } else drag = { ...base, what: o && !o.gone && !locked() && pointInPolygon(q, o.p) ? 'all' : 'map', i: 0 };
});
cv.addEventListener('pointermove', (e) => {
  const q = back(e.clientX, e.clientY);
  if (!drag) { mouse = straight(q, e.altKey); const was = JSON.stringify(hot); find(q); cv.className = pen ? 'pen' : hot ? 'dot' : ''; if (pen || JSON.stringify(hot) !== was) paint(); return; }
  if (!drag.moved && Math.hypot(e.clientX - drag.px, e.clientY - drag.py) < 4) return;
  if (!drag.moved) { drag.moved = true; if (drag.what !== 'map' && drag.before) { undo.push(drag.before); redo = []; } }
  const o = sel(); if (drag.what === 'map') { at.x -= q.x - drag.from.x; at.z -= q.z - drag.from.z; } else if (o && drag.what === 'corner') o.p[drag.i] = q; else if (o) { o.p = o.p.map((c) => ({ x: c.x + q.x - drag!.from.x, z: c.z + q.z - drag!.from.z })); drag.from = q; }
  paint();
});
cv.addEventListener('pointerup', (e) => {
  const d = drag; drag = null; if (!d) return; const q = back(e.clientX, e.clientY);
  if (d.moved || !d.before) { if (d.what !== 'map') { const o = sel(); if (o) { const p = wound(o.p); if (p !== o.p) { const n = p.length, f = (w: number) => (2 * n - 2 - w) % n; o.front = o.front === null ? null : f(o.front); o.doors = o.doors.map(f); o.p = p; } } changed(); } return; }
  if (pen) { const s = straight(q, e.altKey); if (pen.length > 2 && Math.hypot(X(pen[0].x) - e.clientX, Y(pen[0].z) - e.clientY) < 12) return finish(); pen.push(s); return paint(); }
  if (e.button || d.what === 'corner') return; const hit = [...all.values()].filter((o) => !o.gone && pointInPolygon(q, o.p)).pop(); if (hit?.id !== pick || !hit) choose(hit?.id ?? -1);
});
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('wheel', (e) => { e.preventDefault(); const q = back(e.clientX, e.clientY); at.k = Math.min(40, Math.max(0.5, at.k * (e.deltaY > 0 ? 1 / 1.2 : 1.2))); const n = back(e.clientX, e.clientY); at.x += q.x - n.x; at.z += q.z - n.z; paint(); }, { passive: false });
window.addEventListener('resize', paint);
window.addEventListener('beforeunload', (e) => { if (saved && text() !== saved) e.preventDefault(); });
const spin = (a: number) => edit((o) => { const n = o.p.length, c = o.p.reduce((s, q) => ({ x: s.x + q.x / n, z: s.z + q.z / n }), { x: 0, z: 0 }), k = Math.cos(a), s = Math.sin(a); o.p = o.p.map((q) => ({ x: c.x + (q.x - c.x) * k - (q.z - c.z) * s, z: c.z + (q.x - c.x) * s + (q.z - c.z) * k })); });
const right = () => { const o = sel(); if (!o || o.gone) return next(); const why = locked() ? null : problem(o); if (why) return say(`${why}. Fix that first.`, 'bad'); if (!o.ok) edit((b) => { b.ok = true; }, true); say(''); next(); };
const penOn = () => { pen = pen ? null : []; door = null; if (pen) pick = -1; panel(); };
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey) { if (k === 's') { e.preventDefault(); if (!$('save').disabled) void save(); } else if (k === 'z' && !typing(e)) { e.preventDefault(); if (e.shiftKey) step(redo, undo); else step(undo, redo); } else if (k === 'y' && !typing(e)) { e.preventDefault(); step(redo, undo); } return; }
  if (typing(e)) return;
  if (k === 'escape') { if (pen) pen = null; else if (door) door = null; else pick = -1; panel(); } else if (k === 'n') penOn(); else if (k === 'enter') { if (e.target instanceof HTMLButtonElement) return; if (pen) finish(); else right(); } else if (k === 'delete') edit((o) => { remove(o); }); else if (k === 'q' || k === 'e') spin(((k === 'q' ? -1 : 1) * Math.PI) / 180);
  else if (k.startsWith('arrow') && sel()) { e.preventDefault(); const m = e.shiftKey ? 1 : 0.2, dx = k === 'arrowleft' ? -m : k === 'arrowright' ? m : 0, dz = k === 'arrowup' ? -m : k === 'arrowdown' ? m : 0; edit((o) => { o.p = o.p.map((q) => ({ x: q.x + dx, z: q.z + dz })); }); }
});
const typing = (e: Event) => e.target instanceof HTMLInputElement && e.target.type === 'text' || e.target instanceof HTMLSelectElement;
const remove = (o: One) => { if (o.id >= NEW) { all.delete(o.id); pick = -1; } else o.gone = true; };
for (const [k, v] of Object.entries(KINDS)) $<HTMLSelectElement>('kind').add(new Option(v, k));
const on = (id: string, f: () => void) => $(id).addEventListener('click', f);
on('next', next); on('new', penOn); on('undo', () => step(undo, redo)); on('redo', () => step(redo, undo)); on('save', () => void save()); on('ok', right); on('square', () => edit((o) => { const p = squared(o.p); if (p === o.p) say('This shape cannot be squared by itself. Drag the corners.', 'bad'); else { o.p = p; say(''); } }));
on('gone', () => edit(remove)); on('reset', () => { const o = sel(); if (o && o.id < NEW) { keep(); all.set(o.id, fresh(o.id)); changed(); } }); on('front', () => { door = door === 'front' ? null : 'front'; panel(); }); on('more', () => { door = door === 'more' ? null : 'more'; panel(); });
for (const k of ['photo', 'roads', 'old'] as const) on(k, () => { show[k] = !show[k]; panel(); });
$<HTMLSelectElement>('kind').onchange = (e) => edit((o) => { o.kind = (e.target as HTMLSelectElement).value as Kind; }); $<HTMLSelectElement>('floors').onchange = (e) => edit((o) => { o.floors = Number((e.target as HTMLSelectElement).value) || undefined; }); $<HTMLSelectElement>('roof').onchange = (e) => edit((o) => { o.roof = ((e.target as HTMLSelectElement).value || undefined) as Roof | undefined; });
$<HTMLInputElement>('inside').onchange = (e) => edit((o) => { o.inside = (e.target as HTMLInputElement).checked; }); $<HTMLInputElement>('landmark').onchange = (e) => edit((o) => { o.landmark = (e.target as HTMLInputElement).value; }, true);

const start = async () => {
  const selector = $<HTMLSelectElement>('town');
  selector.value = town;
  selector.onchange = () => {
    location.assign(selector.value === 'rockport' ? '?town=rockport' : location.pathname);
    selector.value = town;
  };
  unpackAll({ v: 1, buildings: [] }); panel();
  const [f, land] = await Promise.all([fetch(FILE).then((r) => r.json()), unzip(north ? '/assets/map/rockport/land.dat' : '/assets/map/land.dat')]);
  heights = unpack(land, GRID, 0.02, -100); const file = readTraced(f); if (!file) return say('traced.json does not make sense. Nothing was changed.', 'bad');
  unpackAll(file); saved = text(); let draft: TracedFile | null = null; try { draft = readTraced(JSON.parse(localStorage.getItem(DRAFT) ?? 'null')); } catch { /* no draft */ }
  if (draft) { unpackAll(draft); if (text() !== saved) say('Your unsaved changes from last time are here.'); }
  panel(); Object.assign(window, { trace: { all: () => all, pick: () => pick, at: () => at, X, Y, text, goTo: (i: number) => goTo(all.get(i)!) } });
};
start().catch((e: Error) => say(`This page did not load: ${e.message}`, 'bad'));
