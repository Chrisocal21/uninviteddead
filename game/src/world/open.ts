/** The buildings you can go into: a spot inside each, and how it is laid out. The first is the shop on Main Street. */
import type { PlanName } from './plans';
export const OPEN_AT: { x: number; z: number; plan: PlanName }[] = [
  { x: -69, z: 122, plan: 'store' }, { x: 86, z: 84, plan: 'house' }, { x: 81, z: 57, plan: 'house' }, { x: 15, z: -62, plan: 'house' },
  { x: 88, z: 121, plan: 'clinic' }, { x: 74, z: 210, plan: 'diner' }, { x: -36, z: -138, plan: 'workshop' },
  // both sides of Main Street
  { x: -37, z: 170, plan: 'hardware' }, { x: -25, z: 170, plan: 'sports' }, { x: -16, z: 166, plan: 'bakery' }, { x: -8, z: 170, plan: 'barber' }, { x: 1, z: 170, plan: 'theatre' }, { x: 9, z: 170, plan: 'drugs' }, { x: 17, z: 170, plan: 'tavern' },
  { x: 24, z: 170, plan: 'shoes' }, { x: 32, z: 170, plan: 'thrift' }, { x: 40, z: 164, plan: 'bank' }, { x: 48, z: 164, plan: 'books' }, { x: 59, z: 168, plan: 'grocery' }, { x: 74, z: 168, plan: 'auto' },
  { x: -35, z: 120, plan: 'feed' }, { x: -23.5, z: 125, plan: 'laundry' }, { x: -16, z: 125, plan: 'florist' },
  // homes all over town (Dec 31, 2026): one near where you start, one across the river, the west side, and the south
  { x: 60, z: 56, plan: 'house' }, { x: 186, z: -204, plan: 'house' },
  { x: -305, z: 118, plan: 'house' }, { x: -326, z: 78, plan: 'house' }, { x: -325, z: 124, plan: 'house' }, { x: -340, z: 168, plan: 'house' }, { x: -405, z: 22, plan: 'house' }, { x: -354, z: 306, plan: 'house' }, { x: -331, z: 359, plan: 'house' },
  { x: 13, z: 460, plan: 'house' }, { x: 38, z: 475, plan: 'house' }, { x: 26, z: 458, plan: 'house' }, { x: 2, z: 461, plan: 'house' }, { x: -451, z: 98, plan: 'house' },
  // the volunteer fire station, with the axe and the generator. It stands on the land that came later, where the real one is: on the south side of Main Street, at the western end of town
  { x: -829.6, z: 231, plan: 'fire' },
];
