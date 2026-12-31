/** What Chris can listen to and look at in "Try things out" (docs/TRY_OUT.md), and pick. Pure data: a row is one thing in the game, with what it does now and what it could do. */
import type { Look } from '../weather/rain';

export type RowId = 'birds' | 'crickets' | 'owl' | 'wind' | 'woods' | 'river' | 'rainSound' | 'rainLook' | 'rainGround';
/** `file`: a recording in `public/assets/audio`. `made`: made by code as it plays. `owls`: when the owl calls. `look`: how the rain falls. */
export type Choice = { id: string; name: string; about: string; file?: string; made?: 'rain' | 'wind'; owls?: 'often'; look?: Look; /** How wet the ground gets, and how much of it stands in puddles (0 to 1). */ ground?: { wet: number; pools: number }; /** Whose it is, and the license, as read on its own page. */ by: string };
export type Row = { id: RowId; name: string; about: string; /** What the game does today, in words. */ now: string; /** The game is silent, or dry, here today: then Now is Off. */ none?: true; choices: readonly Choice[] };
export type Group = { id: string; name: string; about: string; rows: readonly Row[] };

const SARDIN = 'Joseph Sardin, BigSoundBank, CC0', AW = 'AllWeatherJS by Max Liebscher, MIT', OURS = 'Made by us';
export const GROUPS: readonly Group[] = [
  { id: 'outside', name: 'Outside', about: 'What you hear when nothing happens. They get louder and quieter with where you stand.', rows: [
    { id: 'wind', name: 'Wind', about: 'Rises and falls with the same gusts that move the grass.', now: 'Nothing', none: true, choices: [
      { id: 'open', name: 'Open wind', about: 'A real recording, steady', file: 'wind', by: SARDIN },
      { id: 'field', name: 'Wind in a field', about: 'A real recording from Texas, with dry grass in it', file: 'try/wind_field', by: 'felix.blume, Freesound 217506, CC0' },
      { id: 'made', name: 'Made by code', about: 'Never repeats, and follows each gust', made: 'wind', by: AW },
    ] },
    { id: 'woods', name: 'Woods', about: 'Leaves and branches. Only under the trees.', now: 'Nothing', none: true, choices: [{ id: 'leaves', name: 'Wind in the trees', about: 'A real recording', file: 'forest', by: SARDIN }] },
    { id: 'river', name: 'River', about: 'Louder the nearer you come.', now: 'Nothing', none: true, choices: [
      { id: 'small', name: 'Small stream', about: 'A real recording, close and splashy', file: 'river', by: SARDIN },
      { id: 'soft', name: 'Softer stream', about: 'A real recording, calmer', file: 'try/stream', by: 'gluckose, Freesound 333987, CC0' },
    ] },
    { id: 'birds', name: 'Birds', about: 'From sunrise to sunset.', now: 'A real recording from a forest', choices: [] },
    { id: 'crickets', name: 'Crickets', about: 'Once it is dark.', now: 'A real recording from the country', choices: [{ id: 'summer', name: 'Summer night', about: 'A real recording, warmer and closer', file: 'try/crickets', by: 'Lisa Redfern, SoundBible 2083, public domain' }] },
    { id: 'owl', name: 'Owl', about: 'One bird, far off.', now: 'Now and then, before sunrise', choices: [{ id: 'often', name: 'All night', about: 'The same owl, from dusk until dawn', owls: 'often', by: SARDIN }] },
  ] },
  { id: 'rain', name: 'Rain', about: 'Under a roof you hear it on the roof, and you stay dry.', rows: [
    { id: 'rainLook', name: 'How it looks', about: 'It gives way by itself when the computer gets slow.', now: 'It never rains', none: true, choices: [
      { id: 'drizzle', name: 'Drizzle', about: 'Fine and light, a gray Washington morning', look: { rain: 0.9, many: 2.4, long: 0.02, fine: [0.0006, 0.0013], wind: 1.6, bright: 1.8, strong: 0.8 }, by: AW },
      { id: 'steady', name: 'Steady rain', about: 'You would put a hood on', look: { rain: 0.8, many: 1.9, long: 0.018, fine: [0.0012, 0.0036], wind: 2.6, bright: 1.7, strong: 0.85 }, by: AW },
      { id: 'pour', name: 'Downpour', about: 'Thick, and driven by the wind', look: { rain: 1, many: 2.8, long: 0.02, fine: [0.0018, 0.005], wind: 5, bright: 1.7, strong: 0.9 }, by: AW },
    ] },
    { id: 'rainGround', name: 'Wet ground', about: 'Streets, roofs and grass. It comes with the rain and dries afterwards. Without rain you see it right away.', now: 'Always dry', none: true, choices: [
      { id: 'damp', name: 'Damp', about: 'Darker, and a bit of shine', ground: { wet: 0.6, pools: 0 }, by: OURS },
      { id: 'soaked', name: 'Soaked', about: 'Black streets, and puddles that mirror the sky', ground: { wet: 1, pools: 1 }, by: OURS },
    ] },
    { id: 'rainSound', name: 'How it sounds', about: 'Duller and closer when you are inside.', now: 'Nothing', none: true, choices: [
      { id: 'real', name: 'Real rain', about: 'A recording', file: 'try/rain_rec', by: 'alex36917, Freesound 524605, CC BY 4.0' },
      { id: 'made', name: 'Made by code', about: 'Never repeats, and drips from the eaves', made: 'rain', by: AW },
    ] },
  ] },
];
export const ROWS: readonly Row[] = GROUPS.flatMap((g) => g.rows);
export const rowOf = (id: RowId) => ROWS.find((r) => r.id === id)!;

/** What you can switch between in a row, in order: what there is now, each choice, and nothing at all. */
export const waysOf = (r: Row): string[] => ['now', ...r.choices.map((c) => c.id), ...(r.none ? [] : ['off'])];
export const nameOf = (r: Row, way: string) => (way === 'now' ? `Now: ${r.now.toLowerCase()}` : way === 'off' ? 'Off' : r.choices.find((c) => c.id === way)?.name ?? way);
export const choiceOf = (r: Row, way: string) => r.choices.find((c) => c.id === way);
