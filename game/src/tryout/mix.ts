/** How loud each row is for where you stand (0 to 1). Pure. */
import { smoothstep, type Listener } from '../land/audio/mix';
import type { RowId } from './rows';

export type Here = Pick<Listener, 'gust' | 'strength' | 'heightAboveGround' | 'riverDistance' | 'forestAround' | 'sunElevation'> & { /** You are under a roof with walls round you. */ inside: boolean };
export type Loud = Record<Exclude<RowId, 'rainLook' | 'rainGround' | 'owl' | 'birds'>, number>;
export function loudness(h: Here): Loud {
  const { inside } = h, blow = 0.35 + 0.65 * h.gust * (0.5 + h.strength), shut = inside ? 0.3 : 1;
  return {
    wind: Math.min(1, blow * (0.8 + 0.2 * smoothstep(2, 30, h.heightAboveGround))) * (1 - 0.45 * h.forestAround) * shut,
    woods: smoothstep(0.08, 0.6, h.forestAround) * (0.45 + 0.55 * h.gust) * shut,
    river: Math.pow(smoothstep(70, 4, h.riverDistance), 1.6) * shut,
    crickets: smoothstep(-2, -10, h.sunElevation) * shut,
    rainSound: inside ? 0.75 : 1,
  };
}
/** Through a wall or a roof the high notes go first (Hz). */
export const dull = (inside: boolean, row: RowId) => (inside ? (row === 'rainSound' ? 1400 : 700) : 18000);
