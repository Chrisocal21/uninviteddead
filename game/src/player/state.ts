/** Everything there is to know about what a player is doing. Your own view is drawn from this and nothing else, so the body others see can be drawn from the same record. */
import type { HeldId, Off } from '../gun/rules';
import type { On } from '../gun/parts';
import type { ItemId } from '../loot/loot';
import type { Whole } from '../friend/rest';
import type { Deed } from './deeds';
import type { Using } from './use';
export type PlayerState = {
  x: number; y: number; z: number; yaw: number; pitch: number; speed: number; grounded: boolean; running: boolean;
  /** 0 to 1. Crawling is both at 1. */ crouched: number; prone: number; /** -1 left to 1 right. */ lean: number; /** 0 to 1 through a climb, or null. */ climbing: number | null;
  /** What is in their hands. */ gun: HeldId; ammo: number; aiming: boolean; /** 0 to 1 through a reload or a bash, or null. */ reload: number | null; bash: number | null; /** 0 to 1 through working the pump of a shotgun. */ rack?: number; /** Shots fired so far. */ shots: number; down: boolean;
  /** Something being done with the hands, and 0 to 1 through it. */ use: { what: Using; k: number; /** What they eat or drink. */ item?: ItemId; /** How that was made (`camp/mix.ts`). */ mix?: string; /** Searching something that stands there, not lying at their feet. */ standing?: boolean } | null;
  /** What the free hand is doing, 0 to 1 through it, and what it holds. */ deed?: { how: Deed; k: number; item?: ItemId }; /** Where the thing is that it goes to, for your own view. */ to?: { x: number; y: number; z: number } | null; /** What they swing at is wood: both hands are on it. */ wood?: boolean; /** A fishing rod in both hands, whatever `gun` says. */ rod?: boolean;
  /** Their flashlight is on. */ light?: boolean; /** What is on the weapon in their hands, if anything. */ parts?: On;
  /** Left out when there is nothing to say. An animal in their arms; just hurt; the dead are close; talking, or being talked to. */ load?: boolean; hurt?: boolean; /** Showing you something with the right arm. */ points?: boolean; /** The whole body does this recorded move, this far into it (s): sitting by a fire, getting up off the ground. */ whole?: Whole; /** This hit is with the free hand, or a foot. */ off?: Off; /** Their blade is up, against a blow. */ guard?: boolean; /** It is a hammer they are swinging, at something they build. */ builds?: boolean; foes?: boolean; talk?: 'says' | 'hears';
};
