/** What there is to do, one thing after another: from your first day to a place that stands up to the horde. Pure rules, no page. No story in here. */
export const CHAPTERS = ['Getting by', 'A place to sleep', 'Living off the land', 'Holding out'] as const;
/** Is building your own base part of the game? Not for now: first you live in what you find (Chris, Dec 30, 2026). All of it is still there, what somebody built stays, and the test tools open it again. */
export const BUILDING = false as boolean;
type Goal = { in: number; title: string; more: string };
export const GOALS = {
  search: { in: 0, title: 'Look for supplies', more: 'Search a house, a car or a body' },
  fire: { in: 0, title: 'Light a campfire', more: '6 branches from trees, 2 fiber from ferns. Then K' },
  boil: { in: 0, title: 'Make water safe', more: 'Fill a bottle at a tap or the river, boil it in your pot over a fire. At your own fire the pot needs a grate, out of an old barbecue' },
  bedroll: { in: 1, title: 'Put up your tent', more: '6 branches, 2 rope and both your tarps. A rope is 3 fiber' },
  hammer: { in: 1, title: 'Find a hammer', more: 'The house by the old bridge' },
  boards: { in: 1, title: 'Shut up a house', more: 'Nail 4 boards over its doors and windows' },
  house: { in: 1, title: 'Make a house yours', more: 'Shut its doors and sleep there' },
  table: { in: 1, title: 'Make a crafting table', more: '6 planks, 10 nails, 5 scrap metal, 2 spare parts. Then K' },
  box: { in: 1, title: 'Make a wood box', more: '8 planks, 8 nails, at your crafting table. A stick basket will do as well' },
  berries: { in: 2, title: 'Pick wild berries', more: 'Bushes with berries on them, in the woods' },
  tree: { in: 2, title: 'Cut down a tree', more: 'Swing an axe at it. You can make one out of stone' },
  planks: { in: 2, title: 'Cut a log into planks', more: 'On the Crafting tab, with a hatchet' },
  rod: { in: 2, title: 'Make a fishing rod', more: '2 branches, 4 fiber or fishing line, 1 nail, at your crafting table' },
  fish: { in: 2, title: 'Catch a fish', more: 'Deep water. Pull when the float goes under' },
  hunt: { in: 2, title: 'Hunt an animal', more: 'Deer feed in the clearings, morning and evening' },
  meal: { in: 2, title: 'Cook a meal', more: 'At a fire. Your recipes are on the Crafting tab' },
  grow: { in: 2, title: 'Harvest a planter', more: 'Three back yards have some' },
  stew: { in: 2, title: 'Make a stew', more: 'Meat or fish, 2 vegetables, water, at a fire' },
  build: { in: 3, title: 'Build something', more: 'Hammer, planks and nails' },
  horde1: { in: 3, title: 'Get through a horde', more: 'Every fifth night' },
  horde2: { in: 3, title: 'Get through 2 hordes', more: 'Each one is bigger than the last' },
  horde3: { in: 3, title: 'Get through 3 hordes', more: 'Each one is bigger than the last' },
  horde5: { in: 3, title: 'Get through 5 hordes', more: 'Each one is bigger than the last' },
  horde10: { in: 3, title: 'Get through 10 hordes', more: 'That is fifty nights' },
} as const satisfies Record<string, Goal>;
export type GoalId = keyof typeof GOALS;
export const GOAL_IDS = Object.keys(GOALS) as GoalId[];
/** The ones there are to do now. */
export const TO_DO = GOAL_IDS.filter((g) => BUILDING || g !== 'build');
export const doneOf = (v: unknown): GoalId[] => (Array.isArray(v) ? GOAL_IDS.filter((g) => v.includes(g)) : []);
/** The first one still open, or null when you have done them all. `later`: not what you need now, so it waits until the rest is done. */
export const nextGoal = (done: ReadonlySet<GoalId>, later: readonly GoalId[] = []): GoalId | null => TO_DO.find((g) => !done.has(g) && !later.includes(g)) ?? TO_DO.find((g) => !done.has(g)) ?? null;
/** Which goals this many hordes are worth. */
export const forHordes = (n: number): GoalId[] => ([1, 2, 3, 5, 10] as const).filter((k) => n >= k).map((k) => `horde${k}` as const);
/** Each horde you get through teaches you to carry more: places in your pack, on top of the usual. */
export const MORE = 2, MOST = 8;
export const extraPlaces = (hordes: number) => Math.min(MOST, MORE * Math.max(0, hordes));
