/** The night when two play together: it passes once both of you lie in a bed, and until then the bed says who is still missing. Pure rules, no page. */

/** `me`, `them`: who is in bed. `name`: the other one. `key`: what lies down. `safe`: what there is still to do before you sleep here. */
export type Beds = { me: boolean; them: boolean; name: string; key: string; safe: string };
export const both = (b: Pick<Beds, 'me' | 'them'>) => b.me && b.them;
/** What the bed says. In it, there is nothing to press: you wait, or walk. */
export const bedSays = ({ me, them, name, key, safe }: Beds): string => (me ? `${them ? 'You both lie awake for a moment' : `Waiting for ${name} to lie down too`}. Walk to get up` : them ? `${key} to sleep until morning. ${name} is in bed already` : `${key} to lie down. The night passes once ${name} is in a bed too. ${safe}`);
/** The task while the other one waits for you. */
export const waits = (name: string) => ({ title: 'Go to bed', more: `${name} is in bed. Then the night passes` });
