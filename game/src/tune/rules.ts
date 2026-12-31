/** Which graphics somebody gets when they never picked: a guess from the chip's name, then measured while they walk. Also what to say when the game cannot run. Pure rules. Plan: docs/GRAPHICS.md, G.1. The chip names began in Least Concern's `hardware.ts`. */
import type { Tier } from '../land/render/quality';

const ORDER: readonly Tier[] = ['low', 'medium', 'high'], rank = (t: Tier) => ORDER.indexOf(t), nudge = (t: Tier, by: number): Tier => ORDER[Math.min(2, Math.max(0, rank(t) + by))];
const isTier = (v: unknown): v is Tier => ORDER.includes(v as Tier);
export const TITLE: Record<Tier, string> = { low: 'Low', medium: 'Medium', high: 'High' };

export type Machine = { /** The graphics chip's name, or '' if the browser will not say. */ gpu: string; /** Processor threads, and memory (GB, Chrome only). */ cores?: number; memory?: number; browser: string };
/** Built in chips whose names look like a card's come first. */
const SMALL = /swiftshader|llvmpipe|software|basic render|vega (3|5|6|7|8|9|10|11)\b/i;
const BIG = /\brtx\b|\bgtx\b|quadro|radeon(\(tm\))? (rx|pro)\b|\barc(\(tm\))? (a|b|pro )\w*\d|apple m\d+ (pro|max|ultra)/i, MIDDLE = /apple m\d+|apple gpu/i;
/** A gaming laptop's card: the same name as the big one, and about half of it. */
const THIN = /laptop|mobile|max-q|\b(rx|gtx|rtx) ?\d{3,4} ?(m|s)\b|\barc(\(tm\))? a\d+m\b/i;
/** The chip alone. Anything built in, old, or that will not say its name starts on Low, a gaming laptop on Medium: it goes up by itself if there is room. */
export const chipTier = (gpu: string): Tier => (SMALL.test(gpu) ? 'low' : BIG.test(gpu) ? (THIN.test(gpu) ? 'medium' : 'high') : MIDDLE.test(gpu) ? 'medium' : 'low');
/** The first guess. A small processor or little memory takes it down one. */
export const guess = (m: Machine): Tier => nudge(chipTier(m.gpu), (m.cores && m.cores <= 4) || (m.memory && m.memory <= 4) ? -1 : 0);
/** The name, unless the game will draw on another chip than the one that gave it. `vendor`: who made the one it draws on, if known. */
export const sameChip = (gpu: string, vendor: string) => (!/^(nvidia|amd|intel|apple)$/i.test(vendor) || (vendor.toLowerCase() === 'amd' ? /amd|radeon|\bati\b/i : new RegExp(vendor, 'i')).test(gpu) ? gpu : '');

/** What Auto knows about this computer. `top`: never above this again. `done`: nothing left to measure. */
export type Auto = { on: string; tier: Tier; top: Tier; done: boolean };
const isAuto = (v: unknown): v is Auto => { const a = v as Auto | null; return !!a && typeof a === 'object' && typeof a.on === 'string' && isTier(a.tier) && isTier(a.top) && typeof a.done === 'boolean'; };
/** What to start on. `picked`: what the player chose, if they ever did. That always wins. A new chip or browser starts Auto over. */
export function start(picked: unknown, kept: unknown, m: Machine): { choice: Tier | 'auto'; tier: Tier; auto: Auto; measure: boolean } {
  const on = `${m.gpu}|${m.browser}`, auto: Auto = isAuto(kept) && kept.on === on ? kept : { on, tier: guess(m), top: 'high', done: false };
  return isTier(picked) ? { choice: picked, tier: picked, auto, measure: false } : { choice: 'auto', tier: auto.tier, auto, measure: !auto.done };
}
/** Under the first it is too slow, over the second there is room for more (frames a second). */
export const SLOW = 45, ROOM = 100;
/** One step at most, for next time. Once it had to step down it never goes up again, so it cannot flip back and forth. */
export function judge(a: Auto, fps: number): Auto {
  if (fps < SLOW) { const tier = nudge(a.tier, -1); return { ...a, tier, top: tier, done: tier === 'low' }; }
  const up = nudge(a.tier, 1);
  return fps > ROOM && up !== a.tier && rank(up) <= rank(a.top) ? { ...a, tier: up, done: false } : { ...a, done: true };
}
export const nextTime = (was: Tier, now: Tier) => (was === now ? '' : rank(now) > rank(was) ? `Your computer can handle ${TITLE[now]} graphics. They start next time.` : `${TITLE[now]} graphics will run smoother here. They start next time.`);

/** Seconds of walking before it counts, how long it measures, the first moment after each start that does not count, and how long you may stand still before the picture is let go. */
const WARM = 10, LONG = 30, SETTLE = 1, PATIENT = 2;
/** The measuring itself. Only frames while you walk count; it goes on where it left off. */
export class Trial {
  private walked = 0; private idle = 0; private settle = SETTLE; private seconds = 0; private work = 0; private frames = 0; private walking = false; private over = false;
  /** Each frame. True while the picture should be held fully sharp, for measuring. */
  step(dt: number, walking: boolean): boolean {
    this.walking = walking;
    if (this.over) return false;
    if (walking) { this.walked += dt; this.idle = 0; } else this.idle += dt;
    const hold = this.walked >= WARM && this.idle < PATIENT;
    if (!hold) this.settle = SETTLE;
    return hold;
  }
  /** One frame: how long since the last, and what it cost (s). The average fps once there is enough. */
  cost(dt: number, work: number): number | null {
    if (this.over || !this.walking || !(dt > 0) || !(work > 0)) return null;
    if (this.settle > 0) { this.settle -= dt; return null; }
    this.seconds += dt; this.work += work; this.frames++;
    if (this.seconds < LONG) return null;
    this.over = true; return this.frames / this.work;
  }
}

/** The browser and its version. */
export function browserOf(ua: string): { name: 'Edge' | 'Opera' | 'Firefox' | 'Chrome' | 'Safari' | 'This browser'; version: number } {
  for (const [name, find] of [['Edge', /Edg\/(\d+)/], ['Opera', /OPR\/(\d+)/], ['Firefox', /Firefox\/(\d+)/], ['Chrome', /Chrome\/(\d+)/], ['Safari', /Version\/(\d+)[\d.]* Safari/]] as const) { const m = find.exec(ua); if (m) return { name, version: Number(m[1]) }; }
  return { name: 'This browser', version: 0 };
}
/** `points`: how many fingers the screen takes. An iPad says it is a Mac. */
export const isPhone = (ua: string, points: number) => /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && points > 1);
/** What this browser can draw with. `gpu`: it has WebGPU. `chip`: and gave a graphics chip for it. `gl`: WebGL 2 on a real graphics chip. */
export type Can = { gpu: boolean; chip: boolean; gl: boolean };
/** How the game draws: WebGPU, or WebGL 2, the older way that nearly every browser on a computer has. The same game and the same picture, a little slower. */
export type Way = 'webgpu' | 'webgl2';
/** `safe`: the player wants the older way (Compatibility mode). Null if there is no way. */
export const wayOf = (can: Can, safe = false): Way | null => (can.gpu && can.chip && !(safe && can.gl) ? 'webgpu' : can.gl ? 'webgl2' : null);
/** WebGL 2 without a graphics chip behind it draws about a picture a second. */
export const realChip = (gpu: string) => !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(gpu);
/** Why the game cannot run here and what to do about it, or null. */
export function refusal(ua: string, points: number, can: Can): string | null {
  if (isPhone(ua, points)) return 'Uninvited Dead needs a computer, with a mouse and keyboard or a controller. Phones and tablets cannot run it yet.';
  return wayOf(can) ? null : `${browserOf(ua).name} is not giving the game your graphics chip. Turn on graphics acceleration in the browser's settings and start it again. If that does not help, update the browser and your graphics driver.`;
}
/** For people whose browser only has the older way. */
export const older = (ua: string) => { const { name } = browserOf(ua); return `${name} draws the game the older way (WebGL 2), which is a little slower. ${name === 'Chrome' || name === 'Edge' ? `The newest ${name}` : 'A new Chrome or Edge'} may run it faster.`; };
/** A laptop with two chips may be using the small one. Chrome on Windows cannot be asked for the other. */
export const twoChips = (gpu: string, ua: string) => (/Windows/.test(ua) && gpu && chipTier(gpu) === 'low' ? 'Have a gaming laptop? In Windows Settings, search for Graphics settings, add your browser and choose High performance.' : '');
