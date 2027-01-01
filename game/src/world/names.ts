/**
 * What every place is called in the game. The land is real, the names on it are ours (docs/TWO_LANES.md): plain ones that could be in Washington. This is the one place to change a name.
 * On the left the real one, as the code, the plans and older saves have it, and on the right ours. The state is Washington, and big places far away keep their names.
 */
export const OURS = {
  // the region and its water
  'Skagit': 'Stillwater', // the valley and the river
  'Baker Lake': 'Barlow Lake', 'Baker River': 'Barlow River', 'Mount Baker': 'Mount Barlow', 'Ross Lake': 'Harlan Lake',
  // the towns along the river
  'Concrete': 'Silo Falls', // and with it Silo Falls High School
  'Rockport': "Barlow's Crossing", 'Marblemount': 'Granite Mount', 'Birdsview': 'Hawksview', 'Hamilton': 'Hampton', 'Lyman': 'Lyle', 'Sedro-Woolley': 'Cedar-Woolsey', 'Burlington': 'Burlingame Flats', 'Mount Vernon': 'Mount Verity', 'Newhalem': 'New Salem',
  // further off, only on the big map (Claude's, for Chris to look over)
  'Darrington': 'Darrow', 'Arlington': 'Allington', 'Marysville': 'Maryfield', 'Everett': 'Everly', 'Anacortes': 'Port Corliss', 'Deception Pass': 'Deliverance Pass', 'Whidbey Island': 'Whitby Island', 'Camano Island': 'Camden Island',
  // roads
  'North Cascades Highway': 'North Pass Highway',
} as const;
export type Real = keyof typeof OURS;
const ALL = Object.keys(OURS).sort((a, b) => b.length - a.length) as Real[], FIND = new RegExp(`\\b(?:${ALL.join('|')})\\b`, 'g');
/** Every real name in a text, turned into ours. For what was written before: a save, or a list that comes from somewhere else. Ours stay as they are. */
export const ours = (text: string): string => text.replace(FIND, (n) => OURS[n as Real]);
export const REGION_NAME = `${OURS.Skagit} Valley`, RIVER_NAME = `${OURS.Skagit} River`, STATE = 'WA';
