/** The buildings you can go into: a spot inside each, and how it is laid out. The first is the shop on Main Street. */
import type { PlanName } from './plans';
export const OPEN_AT: { x: number; z: number; plan: PlanName }[] = [
  { x: -69, z: 122, plan: 'store' }, { x: 86, z: 84, plan: 'house' }, { x: 81, z: 57, plan: 'house' }, { x: 15, z: -62, plan: 'house' },
  { x: 88, z: 121, plan: 'clinic' }, { x: 74, z: 210, plan: 'diner' }, { x: -36, z: -138, plan: 'workshop' },
];
