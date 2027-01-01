import { RIVER_NAME } from '../world/names';
import { TOWNS, type PlaceId } from '../world/places';
import { roadPoint, SR20 } from './route';
import './travel.css';

const DURATION = 8500;
const aerial = new Image();
const relief = new Image();
export function prepareRoad() {
  if (!aerial.src) aerial.src = SR20.image;
  if (!relief.src) relief.src = '/assets/map/near.webp';
}

export function scenicRoad(from: PlaceId, to: PlaceId, moving: boolean) {
  prepareRoad();
  const element = document.createElement('section');
  element.className = 'road-trip';
  element.setAttribute('aria-label', `Route from ${TOWNS[from].name} to ${TOWNS[to].name}`);
  const scenery = document.createElement('canvas'), overview = document.createElement('canvas');
  scenery.setAttribute('aria-hidden', 'true'); overview.setAttribute('aria-hidden', 'true');
  overview.width = 300; overview.height = 170;
  const summary = document.createElement('div'); summary.className = 'road-trip-summary';
  const road = document.createElement('p'); road.className = 'road-trip-highway'; road.textContent = `${SR20.shield} · ${SR20.name}`;
  const town = document.createElement('h1'); town.textContent = `${TOWNS[from].name} to ${TOWNS[to].name}`;
  const status = document.createElement('p'); status.setAttribute('role', 'status'); status.textContent = `Following the ${RIVER_NAME} · ${(SR20.distance / 1000).toFixed(1)} km between map edges`;
  summary.append(road, town, status);
  element.append(scenery, overview, summary); document.body.append(element);
  const main = scenery.getContext('2d'), small = overview.getContext('2d');
  const [west, north, east, south] = SR20.bounds, width = east - west, height = south - north;
  const imageReady = () => aerial.complete && aerial.naturalWidth > 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function paint(ctx: CanvasRenderingContext2D, w: number, h: number, x: number, z: number, scale: number, p: number, inset: boolean) {
    const left = w / 2 - (x - west) * scale, top = h / 2 - (z - north) * scale;
    const sx = (x: number) => left + (x - west) * scale, sy = (z: number) => top + (z - north) * scale;
    ctx.fillStyle = '#1b2a24'; ctx.fillRect(0, 0, w, h);
    if (imageReady()) ctx.drawImage(aerial, left, top, width * scale, height * scale);
    else if (relief.complete && relief.naturalWidth) ctx.drawImage(relief, sx(-13000), sy(-13000), 26000 * scale, 26000 * scale);
    ctx.beginPath();
    SR20.points.forEach(([x, z], i) => { if (i === 0) ctx.moveTo(sx(x), sy(z)); else ctx.lineTo(sx(x), sy(z)); });
    ctx.lineJoin = ctx.lineCap = 'round'; ctx.lineWidth = inset ? 5 : 6;
    ctx.strokeStyle = '#17231ed9'; ctx.stroke(); ctx.lineWidth = inset ? 2 : 2.6;
    ctx.strokeStyle = '#f5ce83'; ctx.stroke();
    if (inset || reduced) {
      for (const [i, place] of (['concrete', 'rockport'] as const).entries()) {
        const [ex, ez] = roadPoint('concrete', i), tx = sx(ex), ty = sy(ez);
        ctx.beginPath(); ctx.arc(tx, ty, 3, 0, 2 * Math.PI); ctx.fillStyle = '#ffe9bc'; ctx.fill();
        ctx.font = '600 12px system-ui'; ctx.textAlign = i === 0 ? 'left' : 'right';
        ctx.lineWidth = 3; ctx.strokeStyle = '#0c1510'; ctx.strokeText(TOWNS[place].name, tx, ty - 8);
        ctx.fillText(TOWNS[place].name, tx, ty - 8);
      }
    }
    const [px, pz] = roadPoint(from, p);
    ctx.beginPath(); ctx.arc(sx(px), sy(pz), inset ? 4 : 6, 0, 2 * Math.PI);
    ctx.fillStyle = '#fff4cd'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#7d4d1e'; ctx.stroke();
  }

  const start = performance.now();
  let frame = 0, done = false, waiting = false, lastDraw = -Infinity;
  const draw = (now: number) => {
    if (!done) frame = requestAnimationFrame(draw);
    if (now - lastDraw < 30) return;
    lastDraw = now;
    const elapsed = Math.min(1, Math.max(0, (now - start) / DURATION));
    const p = moving ? elapsed * elapsed * (3 - 2 * elapsed) : 0;
    const ratio = Math.min(1.5, devicePixelRatio || 1), w = Math.max(1, Math.round(element.clientWidth * ratio)), h = Math.max(1, Math.round(element.clientHeight * ratio));
    if (scenery.width !== w || scenery.height !== h) { scenery.width = w; scenery.height = h; }
    const [x, z] = roadPoint(from, p), scale = Math.max(w / 6500, h / 4200);
    if (main) {
      if (reduced) paint(main, w, h, (west + east) / 2, (north + south) / 2, Math.min(w / width, h / height), p, false);
      else {
        const hx = w / (2 * scale), hz = h / (2 * scale);
        paint(main, w, h, Math.max(west + hx, Math.min(east - hx, x)), Math.max(north + hz, Math.min(south - hz, z)), scale, p, false);
      }
    }
    if (small && !reduced) paint(small, overview.width, overview.height, (west + east) / 2, (north + south) / 2, Math.max(overview.width / width, overview.height / height), p, true);
    if (reduced) overview.hidden = true;
    if (moving && elapsed === 1 && !waiting) { waiting = true; status.textContent = `Arriving in ${TOWNS[to].name}…`; }
  };
  draw(start);
  return {
    /** Let the reader see the trip when the town is already cached. Loading runs in parallel. */
    finish: async () => {
      await new Promise<void>((resolve) => setTimeout(resolve, Math.max(0, (reduced ? 1300 : DURATION) - (performance.now() - start))));
      done = true; cancelAnimationFrame(frame); element.classList.add('road-trip-done');
      setTimeout(() => element.remove(), 350);
    },
    stop: () => { done = true; cancelAnimationFrame(frame); element.remove(); },
  };
}
