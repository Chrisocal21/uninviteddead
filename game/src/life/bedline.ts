/** What the bed says about the place you are about to sleep in: not a riddle, but what to do about it. Pure rules. */
import { gapes, safety, type Way } from '../world/ways';

/** `r`: how likely something wakes you. `ways`: of the house you are in, or null anywhere else. `yours`: sleeping here would make it your house. */
export function bedLine(r: number, ways: Way[] | null, yours: boolean): string {
  if (!ways) return r >= 1 ? safety(r) : r >= 0.5 ? 'Not safe out in the open' : safety(r);
  const doors = ways.filter((w) => w.door), open = doors.filter(gapes), panes = ways.filter((w) => !w.door && gapes(w)).length;
  if (open.some((w) => w.door!.broken)) return 'The door is broken. Hang a new one or board it up first';
  if (open.length) return `Shut the door${open.length > 1 ? 's' : ''} first, or they walk in`;
  if (panes) return `Not safe yet: board up ${panes > 1 ? `${panes} broken windows` : 'the broken window'}`;
  if (doors.some((w) => !w.boards)) return `Not safe yet: nail a board over the door${doors.filter((w) => !w.boards).length > 1 ? 's' : ''}`;
  return `${ways.every((w) => w.boards) ? 'Safe' : 'Fairly safe'}${yours ? '. Sleep here once and the house is yours' : ''}`;
}
