/**
 * Quiet talks between the two of them, by a fire after dark or sitting down after a long day. Seldom, short, one thought, with real pauses,
 * and each only once. Chris, Dec 30, 2026: "not going to be too much filler, but something that's going to hit the spot".
 * And small remarks that bring up what they lived through, with what really happened in them (`memory.ts`).
 * They are brother and sister, Nora the older, Wes the younger; both were kids when it began. They carry questions about mom and dad around.
 * No line says what became of anybody, where they are from or how old anybody is: nobody in the game knows, and this repo is public.
 */
import type { Who } from './duo';
import type { Line } from './lines';
import type { Lived, Memory } from './memory';
import { factsOf } from './memory';
import { fill, pickOf, type Used } from './moments';

/** Who says it, what, and how long it is quiet before it (s). */
export type Part = { w: Who; s: string; p: number };
type Said = readonly [Who, string, number?];
export type Talk = {
  /** Never change it: the save keeps it. */ id: string; /** From this day on, and until that one. */ from?: number; to?: number; /** Under the open sky. */ out?: true;
  /** The memory it is about. */ of?: (m: Memory, day: number) => Lived | undefined; say: readonly Said[];
};
const H: Who = 'her', W: Who = 'him';
export const TALKS_: readonly Talk[] = [
  // the first days
  { id: 'first night', to: 1, say: [[W, 'First night.'], [H, 'Don’t count it. Nobody sleeps on the first one.', 2.5]] },
  { id: 'boots', to: 30, say: [[W, 'I still tie my boots the way dad showed me.'], [H, 'They come undone all day.'], [W, 'I didn’t say he was good at it.', 2]] },
  { id: 'wonder', from: 2, say: [[H, 'Do you ever wonder what mom and dad are doing?'], [W, 'All the time.', 3.5], [H, 'Me too.', 2.5], [W, 'I bet they’re arguing about the map.', 4]] },
  { id: 'flashlight', from: 3, say: [[H, 'I used to hold the flashlight when dad fixed the truck.'], [W, 'He always said you held it wrong.'], [H, 'I was watching his hands. I forgot about the light.', 3.5]] },
  { id: 'tent', from: 2, say: [[W, 'Remember when the tent came down in the rain?'], [H, 'You said it was supposed to do that.'], [W, 'I was trying to keep you calm.'], [H, 'I was asleep.', 2]] },
  { id: 'hair', from: 4, say: [[H, 'Mom used to do my hair before school. Every morning.'], [W, 'And you’d be up a tree with it by recess.'], [H, 'I’d sit still for an hour for that now.', 4]] },
  { id: 'feet', from: 2, say: [[W, 'My feet stopped hurting a while ago.'], [H, 'That’s not a good sign.'], [W, 'I know. I’m enjoying it.', 2]] },
  { id: 'top five', from: 3, say: [[W, 'If you could pick anybody to be stuck with.'], [H, 'You’re not in the top five.'], [W, 'Who’s in the top five?', 2.5], [H, 'Go to sleep.', 3]] },
  { id: 'listen', from: 1, say: [[H, 'Listen.'], [W, 'I don’t hear anything.', 3], [H, 'I know. I’m trying to like it.', 3]] },
  { id: 'okay', from: 2, say: [[W, 'Today was okay.'], [H, 'Yeah.', 3]] },
  { id: 'tuesday', from: 5, say: [[W, 'What day is it?'], [H, 'Day {day}.'], [W, 'No, I mean a real one. Like a Tuesday.', 2.5], [H, 'It can be Tuesday.', 3.5]] },
  { id: 'star', from: 3, out: true, say: [[W, 'That one’s the North Star. Dad showed me.'], [H, 'That’s a planet.'], [W, 'Don’t tell dad.', 3.5]] },
  { id: 'hall light', from: 5, say: [[H, 'You used to sleep with the hall light on.'], [W, 'You told everybody that.'], [H, 'I was the one who got up to turn it on.', 3]] },
  // once they have settled into it
  { id: 'song', from: 6, say: [[W, 'What was that song mom always sang in the car?'], [H, 'She never knew the words.'], [W, 'That’s why I can’t find it.', 3.5]] },
  { id: 'number', from: 8, say: [[H, 'I still know our phone number.'], [W, 'Me too.', 3], [H, 'Don’t say it out loud.', 2.5], [W, 'I wasn’t going to.', 3]] },
  { id: 'nice day', from: 7, say: [[W, 'When it’s over, I’m going to a store and I’m paying for something.'], [H, 'For what?'], [W, 'Anything. I just want them to tell me to have a nice day.', 3]] },
  { id: 'asleep', from: 6, say: [[H, 'Are you asleep?'], [W, 'Yeah.', 3], [H, 'Okay. Good night.', 2.5]] },
  { id: 'lost', from: 9, say: [[W, 'Dad said if you’re lost, you stay where you are and somebody comes.'], [H, 'That’s for kids.', 3], [W, 'I know. I just think about it a lot.', 3.5]] },
  { id: 'voice', from: 8, say: [[W, 'You always know what to do.'], [H, 'I don’t. I just say it in mom’s voice.', 3], [W, 'I knew I knew it from somewhere.', 2.5]] },
  { id: 'hands', from: 10, say: [[H, 'Look at that. I’ve got mom’s hands.'], [W, 'Mom’s were cleaner.'], [H, 'Not when she was in the garden.', 3.5]] },
  { id: 'window', from: 11, say: [[H, 'There was somebody at a window once. I didn’t stop.'], [W, 'You told me there was nobody.', 3.5], [H, 'I know what I told you.', 4]] },
  { id: 'map', from: 9, say: [[H, 'If something happens to me, you take the map.'], [W, 'Nothing’s going to happen to you.'], [H, 'Take the map.', 2.5], [W, 'I can’t read your writing.', 3.5]] },
  { id: 'a minute', from: 7, say: [[W, 'I laughed today, and then I felt bad about it.'], [H, 'How long did you feel bad?'], [W, 'About a minute.'], [H, 'That’s about right.', 3]] },
  { id: 'kitchen dream', from: 12, say: [[W, 'I had the dream with the kitchen again.'], [H, 'What were we eating?'], [W, 'I don’t know. Everybody was talking at the same time.', 3.5]] },
  { id: 'kite', from: 13, say: [[H, 'It was me who broke your kite. It wasn’t the wind.'], [W, 'There wasn’t any wind that day.', 3], [H, 'You knew?'], [W, 'You looked so sorry.', 3]] },
  { id: 'miss', from: 10, say: [[H, 'What do you miss? Don’t say food.'], [W, 'Being mad about stupid things.', 4.5], [H, 'You were really good at it.', 2.5]] },
  { id: 'blanket', from: 14, say: [[H, 'I folded a blanket in one of those houses. After we took what we needed.'], [W, 'Why?'], [H, 'I don’t know. It was somebody’s blanket.', 4]] },
  { id: 'adopted', from: 12, say: [[W, 'Did you even like me when we were kids?'], [H, 'I told people you were adopted.'], [W, 'That’s not a no.', 3]] },
  { id: 'a name', from: 15, say: [[W, 'I gave one of them a name today.'], [H, 'Don’t.', 2.5], [W, 'Just a short one.', 3]] },
  { id: 'hat', from: 16, say: [[W, 'Do you ever talk to mom and dad? In your head?'], [H, 'Mom, mostly.', 3], [W, 'What does she say?'], [H, 'Wear a hat.', 3]] },
  { id: 'sleepy', from: 14, say: [[W, 'I’m tired. Not the sleepy kind.'], [H, 'I know which one.', 3.5]] },
  { id: 'good with that', from: 10, say: [[H, 'You were good today.'], [W, 'At what?'], [H, 'I’m not making a list.', 2.5]] },
  { id: 'gray hair', from: 20, say: [[W, 'You’ve got a gray hair.'], [H, 'That one’s from you.'], [W, 'I’ll get you more.', 2.5]] },
  // the long haul
  { id: 'stay', from: 22, say: [[H, 'We could stay here, you know. Not just tonight.'], [W, 'Like, live here?', 3], [H, 'I’m only saying it out loud.'], [W, 'Say it again tomorrow.', 4]] },
  { id: 'yellow', from: 24, say: [[H, 'What color was our kitchen?'], [W, 'Yellow.'], [H, 'I had it green.', 3.5], [W, 'It was yellow. You helped paint it.', 3]] },
  { id: 'count', from: 28, say: [[W, 'I don’t count the days anymore.'], [H, '{Day}.', 2], [W, 'See, that’s why I don’t have to.', 2.5]] },
  { id: 'breakfast', from: 26, say: [[H, 'I used to think somebody was coming.'], [W, 'And now?', 3.5], [H, 'Now I think about breakfast.', 3], [W, 'It’s beans.', 2.5]] },
  { id: 'dads voice', from: 34, say: [[W, 'I can’t do dad’s voice anymore. I used to be good at it.'], [H, 'You were never good at it.'], [W, 'You laughed, though.', 3], [H, 'Every time.', 2.5]] },
  { id: 'glad', from: 38, say: [[H, 'I’m going to say something, and you can’t be funny about it.'], [W, 'Okay.'], [H, 'I’m glad it’s you.', 3.5], [W, 'Okay.', 4]] },
  { id: 'the road', from: 44, say: [[W, 'Do you think they’d know us? If they saw us coming up the road?'], [H, 'Mom would.', 4], [W, 'Yeah. She’d fix my collar first.', 3]] },
  { id: 'scared', from: 40, say: [[H, 'Some days I forget to be scared. Then I remember, and it’s worse.'], [W, 'I could remind you in the morning. So it’s not a surprise.', 3], [H, 'That’s a terrible idea.', 2.5], [H, 'Okay.', 3]] },
  { id: 'four stories', from: 50, say: [[W, 'This is longer than any camping trip we ever did.'], [H, 'Dad ran out of stories on the second night.'], [W, 'He only had four.', 3], [H, 'I’d take any of the four.', 4]] },
  { id: 'people', from: 55, say: [[W, 'If we find a place with people. Do we go in?'], [H, 'You go in. I watch the door.'], [W, 'And then?'], [H, 'Then you wave.', 3]] },
  { id: 'the bus', from: 48, say: [[H, 'I dreamed I missed the school bus.'], [W, 'That’s it? That’s the whole dream?'], [H, 'It was wonderful.', 3.5]] },
  { id: 'who we were', from: 62, say: [[W, 'What do you think you’d be? If none of this happened.'], [H, 'Late for something.', 4], [W, 'I’d be in your driveway, asking to borrow your truck.', 3]] },
  { id: 'the last picture', from: 70, say: [[H, 'I can’t see their faces right away anymore. I have to think.'], [W, 'Dad had the ears.', 4], [H, 'Oh. Yeah. There he is.', 3]] },
  // about what they lived through
  { id: 'the walk', of: (m, d) => m.open('trip', d, 0, 1).find((e) => !e.truck && e.t! >= 3), say: [[H, '{Took} on foot, all the way from {from}.'], [W, 'Dad would’ve made it an adventure.'], [H, 'Dad would’ve taken the truck.', 2.5]] },
  { id: 'counted', of: (m, d) => m.open('fight', d, 0, 0).find((e) => e.n! >= 5), say: [[W, '{N} of them today. I counted, so I wouldn’t have to think.'], [H, 'Did it work?', 3], [W, 'No.', 3.5]] },
  { id: 'found them', of: (m, d) => m.open('down', d, 0, 1).find((e) => e.who === 'her'), say: [[W, 'When you were on the ground, I couldn’t find my hands.'], [H, 'You found them.', 3], [W, 'Yeah. But there was a second there.', 3]] },
  { id: 'the list', of: (m, d) => m.open('down', d, 0, 1).find((e) => e.who === 'him'), say: [[H, 'Don’t go down like that again.'], [W, 'I’ll put it on the list.'], [H, 'I mean it.', 2.5], [W, 'I know you do.', 3]] },
  { id: 'thought that was it', of: (m, d) => m.open('horde', d, 0, 2)[0], say: [[H, 'I thought that was it, with all of them at the door.'], [W, 'Me too.', 3], [H, 'You said you weren’t scared.'], [W, 'I say that every time.', 2.5]] },
  { id: 'sorry fish', of: (m, d) => m.open('fish', d, 0, 0)[0], say: [[W, 'Dad always put the first one back.'], [H, 'We were hungry.'], [W, 'I know. I said sorry to it.', 3]] },
  { id: 'the board', of: (m, d) => m.open('night', d, 0, 2).find((e) => e.n! >= 6), say: [[H, '{N} nights in this place.'], [W, 'I know which board creaks now.'], [H, 'Third one from the door.'], [W, 'Fourth.', 2.5]] },
  { id: 'complained', of: (m, d) => m.open('trip', d, 18, 1e4).find((e) => !e.truck && e.t! >= 2.5), say: [[H, 'Do you remember when we walked to {to}? {Took}.'], [W, 'I complained the whole way.'], [H, 'You complained the next day, too.', 2.5]] },
  { id: 'loudly', of: (m, d) => m.open('fight', d, 12, 1e4).find((e) => e.n! >= 7), say: [[W, 'Remember that day {where}? {N} of them.'], [H, 'I try not to.', 3], [W, 'How did we even do that?'], [H, 'Loudly.', 2.5]] },
  { id: 'the deer', of: (m, d) => m.open('game', d, 0, 1).find((e) => e.what === 'deer' || e.what === 'buck'), say: [[W, 'I always look at the deer first. For a second.'], [H, 'Does it help?', 3], [W, 'It helps me. Not the deer.', 3]] },
  { id: 'first fish', of: (m, d) => m.open('fish', d, 20, 1e4).find((e) => e.first), say: [[H, 'The first fish was on day {then}.'], [W, 'You wrote that down?'], [H, 'I write down the good ones.', 3.5]] },
  { id: 'all those nights', from: 40, of: (m, d) => (m.many('horde') >= 4 ? m.open('horde', d, 0, 1e4)[0] : undefined), say: [[W, '{All} of those nights now.'], [H, 'You used to hold my sleeve.'], [W, 'It was dark. I thought it was my sleeve.', 3]] },
];

/** By day, one of them brings up something you two lived through. The second time it is never the same line. */
type Bring = { id: string; of: (m: Memory, day: number) => Lived | undefined; him: readonly Line[]; her: readonly Line[] };
export const BRINGS: readonly Bring[] = [
  { id: 'walk', of: (m, d) => m.open('trip', d, 0, 3).find((e) => !e.truck && e.t! >= 2), him: [['{Took} from {from} to {to}.', 'My feet want you to know that.'], ['Next time we go to {to}, we take the truck.', 'I’m just planting the idea.']], her: [['It took us {took} to get to {to}.', 'I wrote it down, so next time we can be wrong about something else.'], ['{Took} from {from}.', 'I’m going to sit down now and not discuss it.']] },
  { id: 'drive', of: (m, d) => m.open('trip', d, 0, 4).find((e) => !!e.truck), him: [['{Took}. From {from} to {to}.', 'I love that truck. Don’t tell it.'], ['We drove from {from} to {to}.', 'Like people. Like regular people.']], her: [['{Took} from {from} to {to}.', 'I’ll never say a bad word about that truck again.'], ['I keep thinking we forgot something {where}.', 'It’s just how driving feels.']] },
  { id: 'old way', of: (m, d) => m.open('trip', d, 15, 1e4).find((e) => !e.truck && e.t! >= 2), him: [['Remember when we walked to {to}? That was {ago}.', 'I still have one of the blisters. I named it.'], ['We walked to {to} on day {then}.', 'I’ve been walking for free ever since.']], her: [['Day {then}. {From} to {to}, {took}.', 'We didn’t know a thing back then.'], ['I looked it up. The walk to {to} was {ago}.', 'It feels longer.']] },
  { id: 'fight', of: (m, d) => m.open('fight', d, 1, 30).find((e) => e.n! >= 5), him: [['{Ago}, {where}. {N} of them.', 'When I tell it, it’s more.'], ['We should put up a sign {where}.', 'We were here. It was {n} of them. It was awful.']], her: [['I still think about {ago}, {where}.', '{N} of them. We had no business walking away from that.'], ['Next time there are {n} of them, we leave earlier.', 'I’ve thought it through.']] },
  { id: 'fish', of: (m, d) => (m.many('fish') >= 4 ? m.open('fish', d, 0, 3)[0] : undefined), him: [['That’s {all} fish now, all together.', 'Dad said the big ones come later.'], ['{All} fish.', 'At some point they have to start recognizing us.']], her: [['{All} fish so far.', 'You may go on about it. A little.'], ['I count things. It’s how I stay calm.', 'We’re at {all} fish.']] },
  { id: 'meal', of: (m, d) => m.open('meal', d, 1, 5).find((e) => !!e.what), him: [['I’m still thinking about that {what}.', 'That was {ago}. That’s how good it was.'], ['Can we do the {what} again?', 'I’ll carry the pot. I’ll carry anything.']], her: [['The {what} was good, by the way.', 'I should have said so {ago}.'], ['I put the {what} on the list of good days.', 'It’s allowed to be a meal.']] },
  { id: 'up', of: (m, d) => m.open('down', d, 2, 1e4)[0], him: [['I keep thinking about {where}.', 'You know. The day with the ground.'], ['It’s been a while since one of us was on the ground.', 'I’m only saying it quietly.']], her: [['It was {ago}, {where}.', 'I haven’t forgotten who pulled whom up. That’s all.'], ['We’re better at this than we were {ago}.', 'We had room to be.']] },
  { id: 'nights', of: (m, d) => m.open('night', d, 0, 2).find((e) => e.n! >= 4), him: [['{N} nights in the same place.', 'We have neighbors now. They’re squirrels.'], ['{N} nights here.', 'I hung up my jacket yesterday. On a hook. Like a king.']], her: [['{N} nights here.', 'I’ve started calling it home. Only in my head.'], ['{N} nights, and I know every sound this place makes.', 'It’s mostly you.']] },
  { id: 'hordes', of: (m, d) => (m.many('horde') >= 2 ? m.open('horde', d, 1, 5)[0] : undefined), him: [['{All} of those nights now.', 'I still shake. I’ve just gotten quieter about it.'], ['{All} times they came, and {all} times they left.', 'Well. They stayed. But you know.']], her: [['{All} hordes. I’ve been writing down what works.', 'It’s a short list.'], ['After {all} of those nights, I know one thing.', 'You eat before. Always eat before.']] },
  { id: 'find', of: (m, d) => m.open('find', d, 1, 8).find((e) => !!e.what), him: [['That {what} was the best thing all week.', 'It was a bad week. But still.'], ['Somebody’s looking for that {what}, you know.', 'Good luck to them.']], her: [['I still can’t believe somebody left that {what} behind.', 'People were in such a hurry.'], ['You found that {what} {ago}.', 'I’ve been waiting for the bad news ever since.']] },
  { id: 'first fish', of: (m, d) => m.open('fish', d, 8, 1e4).find((e) => e.first), him: [['Your first fish was on day {then}.', 'I was so jealous I couldn’t eat it. I ate it.']], her: [['You caught your first fish on day {then}.', 'There’s been no talking to you since.']] },
  { id: 'first horde', of: (m, d) => m.open('horde', d, 9, 1e4).find((e) => e.first), him: [['Remember the first time they all came? Day {then}.', 'I said I wasn’t scared. I’d like to take that back.']], her: [['The first horde was on day {then}.', 'I didn’t sleep for two days. I just didn’t say so.']] },
];

/** No remark of this kind again before so many days. */
export const REST_BRING = 18;
/** Something they lived through, if one fits and was not brought up too often. */
export function bringUp(who: Who, m: Memory, day: number, used: Used, rnd: () => number): string[] | null {
  const open = BRINGS.map((b) => ({ b, e: b.of(m, day) })).filter((k): k is { b: Bring; e: Lived } => !!k.e); while (open.length) {
    const { b, e } = open.splice(Math.floor(rnd() * open.length), 1)[0], got = pickOf(b[who], `mem.${b.id}`, factsOf(e, day, m), used, rnd, day, REST_BRING, e.told); if (got) { m.tell(e, day, got.i); return got.say; }
  }
  return null;
}

/** How often two of them talk like that: not again before so many days, and then only on some evenings. */
export const EVENING = { some: { every: 2, luck: 0.62 }, lots: { every: 1, luck: 0.75 }, little: null } as const;
/** It has to be quiet for so long first (s). From this hour by a fire, and from this one if you sit down. */
export const STILL = 22, DARK = 19.5, SEAT = 17;
export type Evening = { day: number; hour: number; /** By a fire that burns, or on a seat. */ fire: boolean; sat: boolean; out: boolean; /** Nothing wrong, nothing to do, and you are not going anywhere. */ calm: boolean };
export const talkOf = (id: string) => `talk.${id}`;
/** A talk that fits tonight and was never had. The ones for these days and the ones about what just happened go first. */
export function talkFor(m: Memory, e: Pick<Evening, 'day' | 'out'>, used: Used, rnd: () => number): Part[] | null {
  const open = TALKS_.filter((t) => !used[talkOf(t.id)] && e.day >= (t.from ?? 1) && e.day <= (t.to ?? 1e9) && (!t.out || e.out)).map((t) => ({ t, of: t.of?.(m, e.day) })).filter((k) => !k.t.of || k.of); if (!open.length) return null;
  const lately = open.filter((k) => (k.of && e.day - k.of.d < 4) || (k.t.to ?? 1e9) <= e.day + 3), from = lately.length && rnd() < 0.6 ? lately : open, { t, of } = from[Math.min(from.length - 1, Math.floor(rnd() * from.length))], facts = { day: e.day, ...(of ? factsOf(of, e.day, m) : {}) };
  const say = fill(t.say.map((s) => s[1]), facts); if (!say) return null; used[talkOf(t.id)] = [e.day]; if (of) m.tell(of, e.day); return t.say.map(([w, , p], i) => ({ w, s: say[i], p: p ?? 1.6 }));
}
/** Is tonight an evening for it? Decided once for each evening. */
export class Evenings {
  private rolled = 0; private yes = false; private still = 0;
  constructor(private rnd: () => number, private used: Used) {}
  /** The day they last had one. */
  get last() { return Object.entries(this.used).reduce((n, [k, v]) => (k.startsWith('talk.') ? Math.max(n, v[0] ?? 0) : n), 0); }
  /** Not quiet any more: from the start. */
  stir() { this.still = 0; }
  /** True when now is the moment. */
  update(dt: number, e: Evening, much: keyof typeof EVENING): boolean {
    const how = EVENING[much], now = how !== null && e.calm && ((e.fire && e.hour >= DARK) || (e.sat && e.hour >= SEAT)); this.still = now ? this.still + dt : 0; if (!how || !now || this.still < STILL) return false;
    if (this.rolled !== e.day) { const last = this.last; this.rolled = e.day; this.yes = (!last || e.day - last >= how.every) && this.rnd() < how.luck; } if (!this.yes) return false; this.yes = false; return true;
  }
}
