/**
 * What they say about what just happened, or about what is right in front of you two. No jokes that could be told anywhere: every line here
 * needs its moment. Chris asked for this on Dec 30, 2026: funny the way it is in real life, never annoying. They are brother and sister, both grown up.
 *   Wes, the younger: teases, shows off with what he knows about the woods, and gets caught out. On your side the moment it counts.
 *   Nora, the older: thinks ahead, keeps count, stays calm. She jokes seldom and dry, so it lands when she does.
 * Their running thing is who was mom's and who was dad's: he learned the woods from dad, as a scout; she was mom's girl and a tomboy. Never what became of anybody: that is the story, and this repo is public.
 * Pure rules, no page. The words in curly brackets are filled in with what really happened.
 */
import type { PlanName } from '../world/plans';
import type { Who } from './duo';
import type { Line } from './lines';

/** Each moment: seconds before the same kind may come again, how likely it is, and how long it is worth a word (s). `kind`: not a joke, so it is said when things are bad, too. */
export type About = { gap: number; luck: number; fresh: number; kind?: true };
const M = 60, usual = { gap: 12 * M, luck: 0.7, fresh: 22 };
export const MOMENTS = {
  /** One of the dead fell right in front of them, or in front of you. */ blood: { gap: 15 * M, luck: 0.6, fresh: 80 }, bloodYou: { gap: 20 * M, luck: 0.35, fresh: 80 }, /** A real fight is over. */ over: { gap: 2 * M, luck: 1, fresh: 80 }, /** One or two of them, and far too many shots. */ wasted: { ...usual, gap: 8 * M }, /** Shots, and nobody fell. */ missed: usual, /** By hand, with a loaded gun on you. */ handy: usual, /** Your shot went right past them. */ nearMiss: { ...usual, luck: 1 },
  burnt: { ...usual, gap: 5 * M, luck: 1 }, dish: { ...usual, gap: 20 * M, luck: 0.6 }, landing: { ...usual, luck: 0.8 }, hops: { ...usual, luck: 0.8 }, sneak: usual, river: { ...usual, luck: 0.8 }, crash: usual, /** One of the dead over the hood. */ hood: usual, offroad: { ...usual, luck: 0.5 },
  /** Empty places in a row. */ empty: { ...usual, luck: 0.8 }, find: { ...usual, luck: 0.8 }, full: usual, apart: { ...usual, luck: 0.45 }, /** Something you could have sat on. */ seat: { ...usual, luck: 0.7 }, tree: { ...usual, gap: 20 * M, luck: 0.6 }, nobite: { ...usual, luck: 0.9, fresh: 60 }, fish: { ...usual, luck: 0.6 }, gotaway: { ...usual, luck: 0.8 },
  wall: { ...usual, gap: 20 * M, luck: 1 }, stare: { ...usual, gap: 20 * M, luck: 1 }, photo: { ...usual, gap: 20 * M }, helped: { gap: 60, luck: 1, fresh: 60, kind: true }, /** A round number of days. */ days: { gap: 0, luck: 1, fresh: 180 }, doors: { ...usual, gap: 20 * M, luck: 0.6 }, /** The truck, up on the lift. It says what it takes, so it is no joke. */ lift: { gap: 600 * M, luck: 1, fresh: 60, kind: true }, /** The first step into a kind of shop. */ shop: { gap: 3 * M, luck: 1, fresh: 30 },
} as const satisfies Record<string, About>;
export type Moment = keyof typeof MOMENTS;
export const MOMENT_IDS = Object.keys(MOMENTS) as Moment[];
export type Facts = Readonly<Record<string, string | number>>;

/** How a real fight went. */
export const HOWS = ['horde', 'close', 'dry', 'hand', 'empty', 'wild', 'big', 'clean', 'plain'] as const;
export type How = (typeof HOWS)[number];
type Told = Exclude<Moment, 'over' | 'shop'>;

export const SAYS: Record<Who, Record<Told, readonly Line[]>> = {
  him: {
    blood: [['Is it on my face?', 'Does it look cool, though?'], ['I had my mouth open.', 'I had my mouth open the whole time.']],
    bloodYou: [['Is that yours?', 'Good. Then it’s gross.'], ['You’re not getting in the truck like that.']],
    wasted: [['{N} shots.', 'I believed in you for about four of them.'], ['I could’ve done that in two.', 'Okay, five. But quieter.']],
    missed: [['Did we win?'], ['What was it?', 'Was it a bird? It’s okay if it was a bird.']],
    handy: [['You have a gun.', 'I’m just saying. It’s right there on you.'], ['I’d have done the exact same thing.', 'From way over there. With a rock.']],
    nearMiss: [['I felt that one go by.', 'Hi. I’m on your side.'], ['Was that for me?', 'What did I do? No, wait. I know what I did.']],
    burnt: [['What was that?', 'No, I mean before.'], ['Coals. You cook on coals, not in the flames.', 'I’ve only said it a hundred times.']],
    dish: [['You made that? Here?', 'Fine. That’s one thing you’re better at.'], ['Oh, that smells good.', 'I’ll try it first. In case it’s dangerous.']],
    landing: [['I heard your knees from here.'], ['You meant to do that, right?', 'Sure. Me too, every time.']],
    hops: [['What’s up there?'], ['I can jump higher than that.', 'I’m not going to show you. But I can.']],
    sneak: [['Who are we hiding from?', 'No, tell me. I’ll hide from them too.'], ['Heel first, then roll. You sound like a marching band.', 'Watch me. Okay, don’t watch me.']],
    river: [['You’re standing in a river.', 'I figured you knew. I just wanted to check.'], ['Is it cold?', 'It looks cold. I’m not coming in.']],
    crash: [['I saw it.', 'I thought you saw it.'], ['Can I drive?', 'No reason. I’m just asking.']],
    hood: [['Does this thing have wipers?', 'I’d try the wipers.'], ['That one didn’t even look.', 'You have to look both ways. Everybody knows that.']],
    offroad: [['The road’s over there.', 'No, this is good. Who needs a spine.'], ['I bit my tongue on that last one.', 'It’s fine. I talk too much anyway.']],
    empty: [['{N} in a row. You’re bad luck.', 'Let me open the next one. It’s all in the wrist.'], ['Somebody got here first.', 'I hope they’re full.']],
    find: [['I saw it first.', 'I didn’t. But I was about to.'], ['Put it in the bag before they come back for it.']],
    full: [['You’re carrying {what}.', 'No, I get it. You never know.'], ['If you fall over, I’m not picking you up.', 'I would. But I’d complain.']],
    apart: [['No, go ahead.', 'I just liked the {what}.'], ['You missed a piece.', 'I’m not helping. I’m just saying you missed one.']],
    seat: [['I was about to sit there.'], ['I called that {what}.', 'Out loud. An hour ago.']],
    tree: [['Timber.', 'I know it already fell. I wanted to say it.'], ['See, you have to read the lean.', 'I’ll teach you. I won’t be nice about it.']],
    nobite: [['Should I be quiet?', 'I’ll be quiet.', 'Is this quiet?'], ['They sit deep at this hour.', 'It’s also you. But mostly the hour.']],
    fish: [['Look at him. He’s huge.', 'Okay, he’s a normal fish. But he’s ours.'], ['Not bad.', 'I’d have had two by now. But not bad.']],
    gotaway: [['I saw it. It was big.', 'I’ll tell people it was big.'], ['He waved. Did you see that? He waved.']],
    wall: [['Is it a good wall?'], ['You’ve been looking at that wall for a while.', 'I looked too. I don’t get it.']],
    stare: [['What?', 'What? I didn’t touch your stuff.'], ['I’ll just stand here, then.', 'This is me. Standing.']],
    photo: [['Was I in it?', 'Take it again. I had my eyes closed.'], ['Get one where it looks like I know what I’m doing.']],
    lift: [['There’s a truck up there. A whole one.', 'The lift needs power, though. The workshop on the north side had a generator.'], ['I bet that one still runs.', 'We’d have to get it down first. With a generator, maybe.']],
    helped: [['Thanks. I mean it.', 'I’d have done the same. Slower, probably.'], ['You came back for me.', 'Okay. Don’t make me talk about it.']],
    days: [['Day {n}, big sister.', 'I thought we’d have matching jackets by now.'], ['{N} days, and I’ve been wrong maybe twice.', 'Don’t say the real number.']],
    doors: [['You left the door open back there.', 'I’m not saying go back. I’ll just think about it all day.'], ['Did you shut that door?', 'I know you didn’t. I was being nice.']],
  },
  her: {
    blood: [['Well, there goes my makeup.', 'And I’d finally got the dirt even.'], ['Is it in my eyebrows?', 'Don’t answer. I can see it on your face.']],
    bloodYou: [['Hold still.', 'No. Now it’s worse. I made it worse.'], ['You’re washing before you touch any of our food.']],
    wasted: [['{N} shots for {dead}.', 'I’d like to hear your side of it.'], ['Well, that wall won’t bother us again.']],
    missed: [['Who were we angry at?'], ['Lovely. Now everybody knows where we live.']],
    handy: [['You do remember the gun.'], ['Very quiet. Very tidy.', 'I’m a little worried about you.']],
    nearMiss: [['That was my good ear.'], ['I’ll be walking behind you from now on.', 'Far behind.']],
    burnt: [['I’ll say something nice about it.', 'Give me a minute.'], ['We could patch the road with that.']],
    dish: [['That smells like a real kitchen.', 'Don’t say anything. Let me have this.'], ['I was going to say something smart.', 'It smells too good.']],
    landing: [['I’d give that landing a four.', 'You lost points for the noise.'], ['Graceful.']],
    hops: [['Are you finished?'], ['I’ll walk on. Catch up when it’s out of your system.']],
    sneak: [['There’s nobody here.', 'You’re very good at it, though.'], ['We could also just walk.']],
    river: [['Those were your dry socks.'], ['Take your time.', 'I’ll be here, with my dry feet.']],
    crash: [['You didn’t want to go around it?'], ['It had been standing there for years.', 'It was doing so well.']],
    hood: [['That one had the right of way.', 'Technically.'], ['You could’ve honked.']],
    offroad: [['I can see the road from here.', 'It looks smooth.'], ['Is this a shortcut, or are we lost with confidence?']],
    empty: [['{N} empty ones.', 'We’re following somebody tidy.'], ['Open the next one slowly.', 'I’d like to hope for a bit longer.']],
    find: [['Somebody hid that well.', 'Not well enough.'], ['Don’t cheer.', 'I’m cheering. I just do it quietly.']],
    full: [['{What}. On purpose?'], ['You look like a yard sale.']],
    apart: [['You enjoyed that.', 'You did. I was watching your face.'], ['Goodbye, {what}.']],
    seat: [['We had a {what}.', 'We had it for almost a minute.'], ['My feet hurt.', 'I only mention it because we used to have a {what}.']],
    tree: [['You did that like you knew where it would land.', 'Did you know where it would land?'], ['If that had gone the other way, I’d be much flatter.']],
    nobite: [['I thought you were the one who knows about fish.'], ['I’m not saying there are no fish.', 'The fish are saying it.']],
    fish: [['He looks surprised.', 'So do you.'], ['Fine. You’re good at this.', 'I’m only saying it once.']],
    gotaway: [['I didn’t see anything.', 'We’ll say there was no fish.'], ['He seemed nice.']],
    wall: [['Should I leave you two alone?'], ['I can wait.', 'So can the wall, I think.']],
    stare: [['Yes?'], ['If you’re waiting for me to blink, I won’t.']],
    photo: [['I hope you got my good side.', 'It’s the one facing away.'], ['A picture of that.', 'No, I’m sure you have your reasons.']],
    lift: [['That truck still has all four wheels.', 'No power for the lift. There was a generator in the workshop, on the north side.'], ['We could drive that one.', 'First we need power, to get it down.']],
    helped: [['We’re not going to talk about that.', 'But thank you.'], ['I was about to get up.', 'I wasn’t. Thank you.']],
    days: [['Day {n}.', 'I keep count, because I know you don’t.'], ['{N} days, and you still walk into every room like it’s yours.']],
    doors: [['The door. Behind you.', 'Never mind. They can let themselves in.'], ['You left it open.', 'I’m sure they’ll wipe their feet.']],
  },
};
/** After a real fight, by how it went. `n`: how many of them fell. `s`: your shots. `l`: rounds you have left. `a`: what you did it with. */
export const OVER: Record<Who, Record<How, readonly Line[]>> = {
  him: {
    horde: [['They came all that way.', 'And we weren’t even nice about it.'], ['I got most of them.', 'Okay. You got most of them. I pointed.']],
    close: [['That was close.', 'I wasn’t worried. My legs were. Not me.'], ['Don’t do that again.', 'I mean it. I’d have to carry all this stuff myself.']],
    dry: [['How much have you got left?', 'That’s not a number. That’s a face.'], ['{L} left?', 'Okay. New plan. We’re nice to everybody.']],
    hand: [['All of them. With {a}.', 'I’m going to give you your socks back.'], ['Show-off.']],
    empty: [['Hello?', 'Okay. Nobody. Good. I would’ve screamed.'], ['Quiet, huh?', 'I call the big house.'], ['That’s right. Keep walking.', 'Okay, there’s nobody there. But I said it.']],
    wild: [['{S} shots. I counted.', 'I was going to help, but you were having such a good time.'], ['Loud. But we got there.', 'I say we. I had my eyes shut.']],
    big: [['I counted {n}.', 'I also counted a mailbox. I panicked.'], ['{N} of them.', 'I loosened them up for you.']],
    clean: [['Not a scratch on me.', 'I was mostly behind you. But not a scratch.'], ['We’re good at this.', 'I’m good at this. You’re coming along.']],
    plain: [['I could’ve done that.', 'Not today. But in general.'], ['Is that all of them?', 'Don’t say yes. It’s always when somebody says yes.']],
  },
  her: {
    horde: [['You have to admire the effort.', 'I don’t. But you have to.'], ['I suppose they’ll want to do that again.']],
    close: [['I had that completely under control.', 'Don’t look at my hands.'], ['We’ll say that went well.', 'If anybody asks.']],
    dry: [['{L} left. I counted.', 'From now on we’re very polite to people.'], ['Check your gun.', 'Go on. I want to watch you find out.']],
    hand: [['With {a}. Every one.', 'You’re washing that before it goes back in the bag.'], ['Remind me to stay on your good side.']],
    empty: [['I don’t see a single one.', 'Nobody say anything hopeful.'], ['Well. Population two.', 'It’s gone up, if you think about it.'], ['The whole street, empty.', 'We could park anywhere.']],
    wild: [['{S} shots for {n}.', 'I’m going to start handing them to you one at a time.'], ['Subtle.']],
    big: [['{N}. I counted, in case you’re about to say it was more.'], ['{N} of them.', 'Next time we wave and cross the street.']],
    clean: [['Not a scratch on either of us.', 'I don’t trust it.'], ['That was actually good, little brother.', 'Don’t make that face.']],
    plain: [['I can’t take you anywhere.'], ['That’s enough exercise for one day.']],
  },
};
/** The first step into each kind of shop. Not a house: there are too many of those. */
export const SHOPS: Record<Who, Partial<Record<PlanName, Line>>> = {
  him: {
    barber: ['Is it bad? My hair.', 'You’d tell me, right? You took too long.'], bakery: ['I can smell it.', 'I can’t. I really want to.'], bank: ['We’re rich.', 'Can’t buy anything. But we’re rich.'], theatre: ['I’m not sitting next to you.', 'You always ask who everybody is.'], books: ['Shh.', 'It’s a bookstore, not a library. Okay. Never mind.'],
    laundry: ['I’ve been wearing these pants for a while.', 'I’m just saying where we are.'], tavern: ['I could drink you under the table.', 'One. I could drink one.'], hardware: ['Okay. Don’t rush me in here.', 'I mean it. Don’t rush me.'], clinic: ['I’m not scared of these places.', 'You go first, though.'], diner: ['I’m getting pancakes.', 'Let me have this.'],
    drugs: ['Get the good stuff.', 'I mean bandages.'], sports: ['I was really good at one of these.', 'Don’t ask which one.'], shoes: ['I’m a ten and a half.', 'If you see one. Two would be better.'], thrift: ['This is my store.', 'These are my people.'], grocery: ['Stay away from the dairy.'],
    auto: ['I know a lot about cars.', 'Ask me what color it is.'], feed: ['Is any of this people food?', 'I’m asking for you.'], florist: ['Should I get you something?', 'They’re dead. It’s the thought.'], store: ['Get whatever you want. I’m buying.'], workshop: ['I’m not touching anything.', 'I’m touching a few things.'],
  },
  her: {
    barber: ['Sit down.', 'I’ve wanted to fix that for years.'], bakery: ['If there’s bread left, keep me away from it.', 'It can vote by now.'], bank: ['They still have pens on little chains.', 'The world ended, and nobody stole the pens.'], theatre: ['Phones off, please.'], books: ['I need ten minutes.', 'That was a lie. I need a week.'],
    laundry: ['You first.', 'I’ve been standing next to you all day.'], tavern: ['One drink.', 'I’ll hold the gun.'], hardware: ['Everything we need is in here.', 'And you’ll come out with rope.'], clinic: ['No appointment.', 'They’ll be furious.'], diner: ['Sit anywhere, I suppose.'],
    drugs: ['Read the label first.', 'Then read it to me.'], sports: ['If you throw me a ball, I’m leaving.'], shoes: ['Find a pair. An actual pair.', 'Left and right. I’ve seen how you work.'], thrift: ['All of this was second hand already.', 'We’re just next in line.'], grocery: ['I had a list.', 'It said food.'],
    auto: ['They told everybody it would be ready by Thursday.'], feed: ['Put that down.', 'It’s for chickens.'], florist: ['Something in here is still growing.', 'Good for it.'], store: ['We should get a cart.', 'One with a bad wheel, so it feels real.'], workshop: ['You don’t have to show me how it works.', 'You’re going to show me how it works.'],
  },
};
/** Some things deserve a word of their own when they come apart. */
export const PIECES: Record<Who, Readonly<Record<string, Line>>> = {
  him: { television: ['I was watching that.'], toilet: ['Somebody’s going to come home to that and be really confused.'], jukebox: ['I had a song picked out.'], 'popcorn machine': ['No. Not the popcorn machine.'] },
  her: { television: ['There was nothing on anyway.'], toilet: ['You might have asked whether anybody needed it.'], jukebox: ['That’s one way to stop a song.'], 'popcorn machine': ['You didn’t even hesitate.'] },
};
/** Their running thing. Each of these once in a whole game, far apart, and only because of what just happened. */
export const KIN: Record<Who, readonly { m: Moment; l: Line }[]> = {
  him: [
    { m: 'crash', l: ['Dad let you steer the truck once.', 'Once. I finally get it.'] }, { m: 'find', l: ['You found all the Easter eggs, too.', 'Mom hid them. I always thought that was strange.'] }, { m: 'fish', l: ['Dad said you talk too much to fish.', 'No, wait. That was me.'] },
    { m: 'tree', l: ['Mom would do your hair, and you’d be up a tree by eight.', 'She blamed me, you know.'] }, { m: 'dish', l: ['That’s mom’s. You made mom’s.', 'Mommy’s girl.'] },
  ],
  her: [
    { m: 'landing', l: ['Mommy’s boy.', 'Come here. Let me see your knee.'] }, { m: 'burnt', l: ['All those camping trips with dad.', 'He never let you cook, did he.'] }, { m: 'river', l: ['You did this on every camping trip.', 'Dad came home with one wet boy and no fish.'] },
    { m: 'tree', l: ['That’s how dad did it.', 'He also told you to stand further back.'] }, { m: 'doors', l: ['You never shut a door when we were kids, either.', 'Mom just followed you around the house.'] },
  ],
};
export const SEATS: readonly string[] = ['couch', 'armchair', 'chair', 'bed', 'stool', 'bench', 'rocking chair', 'barber chair', 'school chair'];

const ONES = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
/** The way you say a number. */
export const spoken = (n: number) => (n < 20 ? ONES[Math.max(0, Math.round(n))] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '') : n === 100 ? 'a hundred' : String(n));
const SLOT = /\{(\w+)\}/g;
/** The line with what really happened in it, or null when something it needs is not known. A slot that starts with a capital starts a sentence. */
export function fill(l: Line, f: Facts): string[] | null {
  let ok = true; const out = l.map((part) => part.replace(SLOT, (_, k: string) => { const v = f[k[0].toLowerCase() + k.slice(1)]; if (v === undefined) { ok = false; return ''; } const s = typeof v === 'number' ? spoken(v) : v; return k[0] === k[0].toUpperCase() ? s[0].toUpperCase() + s.slice(1) : s; })); return ok ? out : null;
}

/** For each kind of remark, the day each of its lines was last said, 0 for never. Kept in the save. */
export type Used = Record<string, number[]>;
export function usedOf(v: unknown): Used {
  const out: Used = {}; if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  for (const [k, a] of Object.entries(v).slice(0, 400)) if (/^[a-z][\w .-]{1,40}$/i.test(k) && Array.isArray(a) && a.length < 40 && a.every((d) => Number.isInteger(d) && d >= 0 && d < 1e6)) out[k] = [...a] as number[];
  return out;
}
/** Said for the last time, as far as this game goes. */
export const ONCE = 1e9;
/** One of these lines that fits the facts: the ones never said first, then the one that was said longest ago, and only after so many days. Null when all of them still rest. `not`: these not. */
export function pickOf(all: readonly Line[], key: string, f: Facts, used: Used, rnd: () => number, day = 1, rest = 0, not: readonly number[] = []): { i: number; say: string[] } | null {
  const was = used[key] ?? [], fits = all.map((l, i) => ({ i, say: fill(l, f), d: was[i] ?? 0 })).filter((k): k is { i: number; say: string[]; d: number } => k.say !== null && !not.includes(k.i)), fresh = fits.filter((k) => !k.d), old = fits.filter((k) => day - k.d >= rest).sort((a, b) => a.d - b.d), first = old.filter((k) => k.d === old[0].d);
  const from = fresh.length ? fresh : first; if (!from.length) return null; const one = from[Math.min(from.length - 1, Math.floor(rnd() * from.length))];
  used[key] = all.map((_, i) => (i === one.i ? Math.max(1, day) : was[i] ?? 0)); return { i: one.i, say: one.say };
}
/** A line rests for so many days, so it is not the same evening after evening. When all that fit are resting, nothing is said. */
export const RESTS = 30;
/** The one about mom or dad that belongs to this moment, if it was never said. */
export function kinFor(who: Who, m: Moment, used: Used, day = 1): Line | null { const i = KIN[who].findIndex((k) => k.m === m); if (i < 0 || used.kin?.[i]) return null; used.kin = KIN[who].map((_, j) => (i === j ? Math.max(1, day) : used.kin?.[j] ?? 0)); return KIN[who][i].l; }
/** What is said about it, or null when there is nothing to say: a shop has its word once, and so have a few things. */
export function wordsFor(who: Who, m: Moment, f: Facts, used: Used, rnd: () => number, day = 1): string[] | null {
  if (m === 'shop') { const l = SHOPS[who][f.plan as PlanName]; return l ? pickOf([l], `shop.${f.plan}`, f, used, rnd, day, ONCE)?.say ?? null : null; }
  if (m === 'over') return pickOf(OVER[who][(f.how as How) ?? 'plain'], `over.${f.how ?? 'plain'}`, f, used, rnd, day, RESTS)?.say ?? null;
  if (m === 'apart') { const l = PIECES[who][f.what as string], own = l && pickOf([l], `apart.${f.what}`, f, used, rnd, day, ONCE); if (own) return own.say; }
  return pickOf(SAYS[who][m], m, f, used, rnd, day, m === 'helped' ? 0 : RESTS)?.say ?? null;
}

/** From here on it was a real fight: so many of them fell. And a big one. */
export const REAL = 3, BIG = 7;
/** It is over after so long without any of it (s), and forgotten after so long (s). None of the dead nearer than this when they joke, and none within that when the street is empty (m). */
export const CALM = 4, FORGET = 80, CLEAR = 25, BARE = 60;
export type After = { /** The nearest of the dead that still stands, as far as the game knows (m). */ clear: number; /** Rounds you have left, or null without a gun. */ rounds: number | null };
/** One fight, from the first shot or the first that falls until it has been quiet for a while. */
export class Fight {
  shots = 0; dead = 0; hands = 0; with = ''; hurt = false; horde = false; private quiet = 0; private told = true;
  private stir() { this.quiet = 0; this.told = false; }
  shot() { this.shots++; this.stir(); }
  fell() { this.dead++; this.stir(); }
  /** You ended one by hand, with this. */
  hand(a?: string) { this.hands++; if (a) this.with = a; }
  /** You two got through the horde. */
  held() { this.horde = true; this.stir(); }
  reset() { this.with = ''; this.shots = this.dead = this.hands = 0; this.hurt = this.horde = false; this.told = true; }
  /** What it comes to, once it is quiet. Only once. */
  update(dt: number, danger: boolean): Moment | null {
    if (danger) { this.quiet = 0; return null; } if ((this.quiet += dt) > FORGET) this.reset(); if (this.told || this.quiet < CALM) return null; this.told = true;
    if (this.dead >= REAL || this.horde) return 'over'; if (!this.dead) { const n = this.shots; this.reset(); return n >= 4 ? 'missed' : null; }
    return this.shots >= 8 && this.shots >= this.dead * 5 ? 'wasted' : this.hands === this.dead && !this.shots ? 'handy' : null;
  }
  /** Every way to put it that is true, the strongest first. */
  hows(a: After): How[] {
    const on: Record<How, boolean> = { horde: this.horde, close: this.hurt, dry: a.rounds !== null && a.rounds <= 3 && this.shots > 2, hand: this.hands === this.dead && this.dead >= REAL, empty: this.dead >= 4 && a.clear > BARE, wild: this.shots >= 12 && this.shots >= this.dead * 4, big: this.dead >= BIG, clean: !this.hurt, plain: true };
    return HOWS.filter((h) => on[h]);
  }
  facts(a: After): Facts { return { n: this.dead, dead: this.dead, s: this.shots, ...(a.rounds !== null ? { l: a.rounds } : {}), ...(this.with ? { a: this.with } : {}) }; }
}

/** What is looked at all the time, instead of told. */
export type Sight = {
  /** You are playing, with nothing open and nothing in your hands to do. */ free: boolean; y: number; grounded: boolean; crouched: number; speed: number; yaw: number; pitch: number; /** How deep you stand (m). */ depth: number; clear: number;
  /** You look at a wall right in front of you, or straight at them. Only asked for while you stand still. */ wall: () => boolean; them: () => boolean;
  /** How fast you drive (m/s), or null on foot. Off the road? */ drives: number | null; off: boolean; plan: string | null; day: number;
};
/** A day worth a word. */
export const round = (d: number) => d === 5 || d === 10 || (d > 0 && d % 25 === 0);
/** Falls from here on are worth a word (m), so many jumps in so long, and how long the rest takes to be odd (s). */
const FALL = 2.6, HOPS = 6, HOP_IN = 9, SNEAK = 30, RIVER = 9, OFF = 14, WALL = 16, STARE = 9, IN = 1.6;
export class Watch {
  private top = 0; private from = 0; private air = false; private hops: number[] = []; private t = 0; private low = 0; private wet = 0; private off = 0; private wall = 0; private eyes = 0; private look = { yaw: 0, pitch: 0 }; private asks = 0; private sees: 'wall' | 'them' | null = null; private plan: string | null = null; private in = 0; private day: number | null = null;
  update(dt: number, s: Sight): { m: Moment; facts?: Facts }[] {
    const out: { m: Moment; facts?: Facts }[] = [], foot = s.drives === null; this.t += dt;
    if (this.day !== null && s.day > this.day && round(s.day)) out.push({ m: 'days', facts: { n: s.day } }); this.day = s.day;
    // in the air, and down again
    if (!foot) this.air = false; else if (!s.grounded) { if (!this.air) { this.air = true; this.top = this.from = s.y; } this.top = Math.max(this.top, s.y); } else if (this.air) {
      this.air = false; if (this.top - s.y > FALL) out.push({ m: 'landing' }); else if (this.top - this.from > 0.3) { this.hops = [...this.hops.filter((t) => this.t - t < HOP_IN), this.t]; if (this.hops.length >= HOPS) { this.hops = []; if (s.clear > 40) out.push({ m: 'hops' }); } }
    }
    const once = (was: number, on: boolean, at: number, m: Moment) => { const now = on ? was + dt : 0; if (was < at && now >= at) out.push({ m }); return now; };
    // creeping about for nobody
    if (s.crouched < 0.5 || s.clear < 45 || !foot) this.low = 0; else if (s.speed > 0.3) this.low = once(this.low, true, SNEAK, 'sneak');
    this.wet = once(this.wet, foot && s.free && s.depth > 0.2 && s.speed < 0.4, RIVER, 'river'); this.off = once(this.off, !foot && s.off && s.drives! > 5, OFF, 'offroad');
    // standing still and looking at one thing
    const still = foot && s.free && s.speed < 0.1 && s.grounded && Math.abs(s.yaw - this.look.yaw) + Math.abs(s.pitch - this.look.pitch) < 0.02; this.look = { yaw: s.yaw, pitch: s.pitch };
    if (!still) { this.sees = null; this.asks = 0; } else if ((this.asks -= dt) <= 0) { this.asks = 1; this.sees = s.them() ? 'them' : s.wall() ? 'wall' : null; }
    this.eyes = once(this.eyes, this.sees === 'them', STARE, 'stare'); this.wall = once(this.wall, this.sees === 'wall', WALL, 'wall');
    // through the door of a shop
    if (s.plan !== this.plan) { this.plan = s.plan; this.in = 0; } else if (s.plan) { const was = this.in; this.in += dt; if (was < IN && this.in >= IN) out.push({ m: 'shop', facts: { plan: s.plan } }); }
    return out;
  }
}
