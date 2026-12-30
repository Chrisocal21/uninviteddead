/**
 * What a companion says that is not about the job: jokes, worries, and what anybody would say. Written for this game. Nothing here is about
 * the story, because this repo is public. Chris said yes to who they are (Dec 30, 2026). The names are still stand-ins.
 *   Wes: dumb jokes with a straight face, and he drops them at once when it counts. Then he is the one who asks how you are.
 *   Nora: dry and sharp, sees everything, funny as if by accident. Says the kind thing quickly and looks away.
 */
import type { Who } from './duo';
/** Several parts are said one after another, with a pause before the last. */
export type Line = readonly string[];
export const ABOUT_ = ['joke', 'calm', 'drive', 'fire', 'morning', 'dusk', 'uneasy', 'scared', 'low', 'after', 'youHurt', 'hurt', 'horde'] as const;
export type Topic = (typeof ABOUT_)[number];

export const LINES: Record<Who, Record<Topic, readonly Line[]>> = {
  him: {
    joke: [
      ['Knock knock.', 'Sorry. Bad idea. Forget I said that.'], ['I named the truck.', 'It’s Gary. Don’t make it weird.'], ['You think the mailman is still trying?', 'Eighteen years late. No tip.'], ['What’s brown and sticky?', 'A stick. I found it earlier. It’s a really good stick.'],
      ['I used to hate Mondays.', 'Now I never know what day it is. Huge improvement.'], ['I had a plan.', 'It was a bad plan. I just liked having one.'], ['I could eat a horse.', 'Relax. I haven’t seen any horses.'], ['My back hurts, my feet hurt, and lunch was cold beans.', 'Best week in years.'],
      ['I’ve been working on my owl call.', 'Don’t ask me to do it. It’s mostly coughing.'], ['Do I look different? I cleaned the hat.', 'I moved the dirt around. Same thing.'], ['If I ever get too serious, tell me.', 'Not now. Now is great.'], ['I counted. You open every door and shut about half.', 'Were you raised in a barn? I like barns.'],
    ],
    calm: [['I still look both ways before I cross. Every time.'], ['Somebody planted those trees. I hope they got to see them this big.'], ['You did good today. Somebody should say it, so I’m saying it.'], ['It gets so quiet here you can hear your own coat.'], ['I keep wondering who lived here. Nice curtains, whoever it was.'], ['One day I’m going to sit down and not get up for a week.']],
    drive: [['Seat belt. I mean it. After all this, I’m not losing you to a ditch.'], ['Are we there yet?', 'What? Somebody had to.'], ['You drive like there’s nobody else on the road.', 'Which, fair.'], ['Traffic really cleared up around here.']],
    fire: [['This right here. This is the good part.'], ['I’d tell you a ghost story.', 'But I feel like we’ve covered that.'], ['Warm feet. People used to have those all the time and never said a word about it.'], ['If I fall asleep, that’s me trusting you. So don’t wander off.']],
    morning: [['Morning. We’re still here. I’m calling that a win.'], ['Sleep okay?', 'You talk in your sleep, by the way. Very bossy.'], ['New day. Same boots.'], ['I dreamed about pancakes. Don’t talk to me for a minute.']],
    dusk: [['Light’s going. Let’s not be heroes about it.'], ['I don’t love this time of day. Let’s find a door that shuts.'], ['Say when, and we head in. I’d say now.']],
    uneasy: [['Stay where I can see you.'], ['No jokes right now. Just keep moving.'], ['Did you hear that? Tell me you didn’t hear that.'], ['I have a bad feeling. I’m usually wrong. Let’s go with that.']],
    scared: [['My hands won’t stop shaking. Give me a second.'], ['I thought that was it. I really did.'], ['Don’t go anywhere without me. Please.']],
    low: [['Some days I just carry things and don’t think. This is one of those.'], ['I’m not mad at you. I’m just tired of being careful.'], ['You ever forget what it was like before? I’m starting to.']],
    after: [['Okay. Okay. Everybody still got all their fingers?'], ['You all right? Look at me. Okay. Good.'], ['I’m fine. Say something normal.'], ['They were people once. I try not to think about it, and then I do.'], ['That was loud. Let’s not be here in ten minutes.']],
    youHurt: [['You’re bleeding. Stop pretending you’re not.'], ['Hey. Bandage first, then we go. I’m not asking.'], ['That looks bad. Sit down for a minute, I’ll watch the street.']],
    hurt: [['It’s not deep. It’s just rude.'], ['I’m okay. Slow, but okay.'], ['Ow. That’s my whole report.']],
    horde: [['We’re still standing. I didn’t think we’d be standing.'], ['Is that all they had?', 'Please don’t tell them I said that.'], ['Come here. No, come here. We made it.']],
  },
  her: {
    joke: [
      ['I put our cans in order. By name.', 'There are four. It still felt good.'], ['I’m in charge of the map from now on.', 'You can be in charge of getting lost.'], ['If anybody asks, I was never afraid of geese.', 'If a goose asks, I’m not here.'], ['I still have a library book from before.', 'The fine must be incredible.'],
      ['You snore.', 'I’m not complaining. I’m collecting evidence.'], ['I’d kill for a coffee.', 'Poor choice of words. I’d walk very far for a coffee.'], ['Do you know what I miss? Being bored.', 'Really bored. In a waiting room. With one magazine.'], ['I read the whole manual for a generator once.', 'The ending was weak.'],
      ['Somebody wrote "back in five minutes" on a door I saw.', 'I respect the confidence.'], ['I made a list of everything that could go wrong today.', 'I ran out of paper, so we’re fine.'], ['You have something on your face.', 'All of it, really. We should find some soap.'], ['I laughed at something you said yesterday.', 'I thought you should know. It won’t happen often.'],
    ],
    calm: [['The moss doesn’t care what year it is. I find that calming.'], ['Look at that light. No, stop for one second and look at it.'], ['I keep a list of the good days. It’s longer than you’d think.'], ['Thank you, by the way. Don’t make me say what for.'], ['There used to be a hum. Fridges, wires, cars. I only noticed it when it stopped.'], ['You’re quiet today. I like it. I just noticed, that’s all.']],
    drive: [['Both hands on the wheel. I’ve seen you open a can.'], ['You missed the turn.', 'There’s no turn. I wanted to see if you were listening.'], ['I like this part. Hardly anything can sneak up on a truck.'], ['Slow down a little. I’m trying to enjoy something here.']],
    fire: [['Five minutes. We’re allowed five minutes.'], ['You’re burning that.', 'I’m kidding. Mostly.'], ['I could sit here until spring.'], ['Give me your hands. No, over the fire. You’re freezing.']],
    morning: [['You were asleep, so I let you be. Don’t get used to it.'], ['Good morning. Nothing ate us.', 'I want that on a pillow.'], ['I checked the doors twice. Then once more. We’re fine.'], ['Eat something before you make any decisions.']],
    dusk: [['We have about an hour of good light. I’d like to spend it indoors.'], ['The birds have stopped. We should take the hint.'], ['Pick a house. Any house. With walls.']],
    uneasy: [['Slowly. Something’s not right here.'], ['Keep your voice down.'], ['I’ve counted the ways out. There are fewer than I like.'], ['If I say run, don’t ask me why.']],
    scared: [['Give me a moment. I’m all right. I’m not, but I will be.'], ['I couldn’t see you. For a second there I couldn’t see you.'], ['I hate that I’m getting good at this.']],
    low: [['I’m all right. I’m just not very good company today.'], ['I keep doing the numbers. How much food, how many days. I’m tired of numbers.'], ['Talk to me about something small. Anything.']],
    after: [['Are you hurt? Tell me the truth.'], ['Breathe. It’s over. Breathe.'], ['Somebody will have heard that. Let’s be gone when they get here.'], ['Every one of them had a front door once. Come on.'], ['You were very brave, or very stupid. I’ll let you know.']],
    youHurt: [['Stop. Let me see it. Stop moving.'], ['That needs a bandage, and you need to stop arguing. You were about to.'], ['You look terrible. We’re resting. That’s decided.']],
    hurt: [['I’ve had worse paper cuts. That’s a lie. Ow.'], ['I’m fine. Don’t look at me like that.'], ['It will leave a mark. I’ll tell people it was a bear.']],
    horde: [['It’s over. Say something, so I know you’re there.'], ['We did that. The two of us. I want a minute to be proud of it.'], ['I had a very good speech ready in case we died.', 'I’ll save it.']],
  },
};
