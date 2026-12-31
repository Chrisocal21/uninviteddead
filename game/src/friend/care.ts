/** What your companion does about a wound of yours: sees to it with whatever they have, or goes off by themself to find something. Pure rules, no page. */
import { STRIPS, STRIP_HEALS } from '../life/wound';
import { item, type ItemId, type Pack } from '../loot/loot';

/** They see to you under this much health, and go off to look for something under this. */
export const SEES = 70, GOES = 45;
/** How long it takes (s), and how far off you can be before they have to start again (m). */
export const DRESSING = 1.9, KEEPS_STILL = 2.8;
/** None of it with the dead after you this near (m), or this soon after a bite (s). They do not leave you alone with any this near, or again so soon after the last time (s). */
const PRESSED = 12, CALM = 2, ALONE = 30, AGAIN = 240;

export type Dressing = { id: ItemId; n: number; heals: number };
/** The best they have for this much missing health, or null. Medicine first, then cloth. */
export function dressing(pack: Pack, missing: number): Dressing | null {
  const id = pack.remedy(missing); if (id) return { id, n: 1, heals: item(id).heals! };
  return pack.count('cloth') >= STRIPS ? { id: 'cloth', n: STRIPS, heals: STRIP_HEALS } : null;
}
export type Wound = {
  health: number; /** Things for a wound that you carry. */ yours: number; /** Do they have anything for it? */ theirs: boolean;
  /** How near the nearest of the dead that is after you is (m), and seconds since you were last hurt. */ danger: number; calm: number;
  /** A big night, or one about to start. */ horde: boolean; /** Seconds since they last went off for this. */ since: number;
};
export function care(w: Wound): 'dress' | 'go' | null {
  if (w.health <= 0 || w.calm < CALM || w.danger < PRESSED) return null;
  if (w.theirs) return w.health < SEES ? 'dress' : null;
  return w.health < GOES && !w.yours && !w.horde && w.danger > ALONE && w.since > AGAIN ? 'go' : null;
}

/** What they say when they start on it, and when they leave. */
export const SAYS = ['Hold still. This will only take a second.', 'Let me see that. Hold still.', 'Don’t look at it. Look at me. Nearly done.'], STAY = ['Stay put. I’ll find something for that.', 'You’re not walking on that. Stay here, I’ll be quick.', 'We’ve got nothing for this. Stay put, I’m going to look.'], RAGS = 'It’s only cloth, but it will hold.';
