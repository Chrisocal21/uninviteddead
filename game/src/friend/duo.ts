/** The two you can play. Whoever you pick, the other one is your companion. Pure, no drawing. */
export type Who = 'her' | 'him';
/** The names stand in until the story has them. `tall`: from the soles to the top of the head (m). Story notes are not in this repo. */
export const HEROES: Record<Who, { name: string; look: string; tall: number }> = {
  her: { name: 'Nora', look: 'Olive raincoat, flannel shirt, glasses', tall: 1.72 },
  him: { name: 'Wes', look: 'Work vest, gray hoodie, ball cap', tall: 1.82 },
};
export const WHO = Object.keys(HEROES) as Who[];
export const other = (w: Who): Who => (w === 'her' ? 'him' : 'her');
/** From a save. Saves from before there was a choice had Wes along, so they go on with him. */
export const whoOf = (v: unknown): Who => (v === 'him' ? 'him' : 'her');
