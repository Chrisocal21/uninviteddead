/** What you can have a companion do near by, until there is no more of it or it is enough. Pure rules. Whatever they gather comes from the same trees, bushes and rocks as yours. */
import type { ItemId } from '../loot/loot';

/** `gives`: what comes of it. `enough`: how much of it they bring at once. `doing`: on their page. `none`: with nothing (more) of it near. */
export const TASKS = {
  wood: { say: 'Wood', order: 'Gather wood', about: 'Branches off the trees near here', gives: 'branch', enough: 20, doing: 'Gathering wood', told: 'gathers wood', none: 'sees no trees here to gather wood from' },
  logs: { say: 'Logs', order: 'Cut a tree down', about: 'One tree, cut up into logs. It takes an axe', gives: 'log', enough: 1, doing: 'Cutting a tree down', told: 'cuts a tree down', none: 'sees no tree here worth cutting down' },
  fiber: { say: 'Plant fiber', order: 'Gather fiber', about: 'Plant fiber from the bushes near here', gives: 'fiber', enough: 20, doing: 'Pulling plant fiber', told: 'pulls plant fiber', none: 'sees no plants here to pull fiber from' },
  stones: { say: 'Stones', order: 'Gather stones', about: 'Stones from the rocks near here', gives: 'stones', enough: 15, doing: 'Gathering stones', told: 'gathers stones', none: 'sees no rocks here to gather stones from' },
  search: { say: 'Search this place', order: 'Search near here', about: 'Every cupboard, car and body near here', gives: null, enough: 0, doing: 'Searching near here', told: 'looks around here', none: 'sees nothing else to search here' },
  mend: { say: 'Mend what is broken', order: 'Mend what is broken', about: 'Walls and doors, with planks and nails from your stores', gives: null, enough: 0, doing: 'Mending what is broken', told: 'mends what is broken', none: 'sees nothing else to mend' },
  strip: { say: 'Take things apart', order: 'Take things apart', about: 'Fences, pallets, trash cans and cars out here, for planks, nails and scrap. With the tools in their pack', gives: null, enough: 0, doing: 'Taking things apart', told: 'takes things apart', none: 'sees nothing else here to take apart' },
  tend: { say: 'Look after the drying rack', order: 'Look after the drying rack', about: 'They stay with it: take down what is dry, put it in a box, and hang up what is left', gives: null, enough: 0, doing: 'Looking after the drying rack', told: 'stays with the drying rack', none: 'sees no drying rack here' },
} as const satisfies Record<string, { say: string; order: string; about: string; gives: ItemId | null; enough: number; doing: string; told: string; none: string }>;
export type Task = keyof typeof TASKS;
export const TASK_IDS = Object.keys(TASKS) as Task[];
/** The ones that bring something out of the woods. */
export const GATHERS = TASK_IDS.filter((t) => TASKS[t].gives !== null);
/** They have got enough of it for one time. */
export const enough = (t: Task, got: number) => TASKS[t].enough > 0 && got >= TASKS[t].enough;
/** The thickest tree they go for (m): a bigger one takes them too long. */
export const SLIM = 0.5;
