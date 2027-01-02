/** Uninvited Dead: load the real land and walk around in it. */
import { WORLD_QUALITY, worldOf, createAmbience, createLandscape, gpuDone, pacing, sunDirection, viewpointPose } from './land';
import { sdPolygon } from './land/valley/geom';
import type { Pt } from './land/valley/types';
import { CROPS, bedBy, bedSolid, facedBox, feed as enrich, jobAt, left as hoursLeft, newYards, pass, patch as earth, pick, plant, pull as uproot, water, type Bed, type CropId, type Soil } from './farm/garden';
import { createGarden } from './farm/gardenView';
import { AWAKE, HERDS, Herds, ROCKPORT_HERDS, WHERE, angry, type Animal, type Where as HitWhere } from './animals/herds';
import { Word, lively } from './animals/share';
import { createAnimals } from './animals/animalView';
import { Trail } from './animals/trail';
import { createTrailView } from './animals/trailView';
import { NATURE, type Kind } from './animals/kinds';
import { INSIDE, LULL, PATIENCE, cannotRest, heard as heardOf, outside as prowls, restless, visits, wakes, type Place as BedAt } from './life/night';
import { FOUL, ILL, KICKED, LEAP, MORNING, MOST, Needs, STRONG, SWUNG, crowdOn, firstDay, isNight, runners, sleepy } from './life/needs';
import { BODY as CAMP_BODY, DRAWS, WOOD } from './camp/numbers';
import { WOODS, big as bigFire, campAround, glows, within as inRing, putWood, roomOn, stateOf, takeWood, woodOn, type Ring, type Wood } from './camp/circle';
import { BY_HAND, BY_HATCHET, CHIPPED, CHIPS, FIBER, GROWS, NEEDS as ROLL_NEEDS, PEBBLES, ROCKS, canMake, facing, lay, make, makings, rollBy, undergrowth, type Roll } from './camp/bedroll';
import { createDropping } from './camp/dropping';
import { createMoving } from './camp/moving';
import { apart as apartOf, burns as fireIn, canPutDown, furnOf, nameOf as mineName, shapeOf as mineShape, type Mine, type Whole } from './camp/whole';
import { isWhole } from './loot/whole';
import { PEGS, Reach, TABS, boardsFor, refuses, saidDays, type Tab } from './camp/bench';
import { createBenchView } from './camp/benchView';
import { SAID as SLEPT, SAME, bagsIn, freeIn, redLeft, sidesOf, sleepsOn, sleptAt, tentBy, type Wake } from './camp/tent';
import { bottlesIn, dips, emptyOnes, fills, gauge as rainGauge, runsIn, type Stands } from './camp/rainBarrel';
import { createRainBarrels } from './camp/rainBarrelView';
import { DRIES, DRY_IDS, dries, dryN, hang, hangSays, isDone, rackText, readyOn, roomOnRack, takeDown as offRack } from './camp/dryRack';
import { createDryRacks } from './camp/dryRackView';
import { createTents, ownBag, tentModel } from './camp/tentView';
import { KIT as BROUGHT } from './friend/companion';
import { SIT_AT, seatSeen, seatSpots, type SeatSpot } from './camp/seats';
import { createKeeper, type Home as Kept_ } from './camp/keeper';
import { DRYING, RAIN, RING, RING_ROWS, TENT } from './camp/numbers';
import { foundThings } from './world/found';
import { Stores, drawn as takenOut, moved as movedIn } from './world/stores';
import { remember, stored } from './land/shared/settings';
import { GREASED, dryBlade, grease, wear as wearOut } from './loot/wear';
import { chip, rockKey, stonesIn } from './camp/rocks';
import { CANS_NEED, FIRE_NEEDS, Trips, fireBy, has, kindle, left as hoursOf, lit as burns, pay, soFar, strung, type Fire } from './camp/camping';
import { inView, spotFor } from './camp/hearth';
import { createCamping } from './camp/campingView';
import { createBedrolls } from './camp/bedrollView';
import { VARIANTS } from './land/plants/species';
import { boiled, dipOut, fillFrom, fillable, isWater } from './camp/cooking';
import { createCooking, type Under } from './camp/cookingView';
import { HOOK, inPan, ironFor, dishesAt, freeFor, freeOn, lookedAt, needsGrate, placeOn, placesFor as ironsFor, slotsOf as takesUp } from './camp/hobs';
import { FLAT, PREPS, PREP_IDS, batch, canCut, prepare, sayPrep, secsFor, wanting } from './camp/prep';
import { workAt, type Work } from './camp/prepShare';
import { createPrepView, type Job } from './camp/prepView';
import type { Extra } from './camp/mix';
import { BOOKS, GOODS, GOOD_IDS, RECIPES as DISHES, POT, addTo, bowlOf, bowlsOf, cardIn, goodsText, mayHave, roomIn, cook, learned, ironOf, RECIPE_IDS as MEAL_IDS, goodsOf, perPlace, portions, putOn, recipesOf, stageAt, takeOff as offIt, type Dish, type RecipeId as MealId } from './camp/recipes';
import { createPan } from './hud/pan';
import { createCookPage, createHalves } from './menu/cooking';
import { SITES as MOST_SITES, asThing, fits as wouldFit, gets, inWords as sitePart, isFull, labelOf, missing, nailed, partsIn, stillNeeds, throwIn, merged, workAt as offFrom, type Site, type SiteId } from './camp/site';
import { createSites } from './camp/siteView';
import { bladeIn, carve, cutSecs, cutsOf } from './animals/cutting';
import { FIR, GREASE, HELPS, HURT, SNARE } from './camp/numbers';
import { emptied as sprung, oddsAt, setAgain, trapText, waits as snares } from './camp/snare';
import { createSnares, snareModel } from './camp/snareView';
import { RECIPES, RECIPE_IDS, canCraft, craft, needsOf, type Recipe as Handmade, type RecipeId } from './camp/craft';
import { LYING, REGROWS, SHOWS, STUB, FALLS, chops, digs, felled, grownTo, shareOf, stumpKey, treeKey, trunkKey, trunkOf, under, woodIn } from './camp/felling';
import { createFelling, type Down } from './camp/fellingView';
import { HANDFULS, bears, berryKey } from './camp/berries';
import { createBerries } from './camp/berriesView';
import { Line, castAt, tired, type Caught } from './life/fishing';
import { createFishing } from './life/fishingView';
import { CALLS, FUELS, LOUD as HUM, burn, canPour, gauge, pour, pull, round as powerRound, SIZE as POWER, type Generator } from './life/power';
import { LAMP_HIGH, createPower, sized, inOne } from './life/powerView';
import { BUILDING, GOALS, extraPlaces, forHordes, nextGoal, type GoalId } from './life/goals';
import { LETTERS, SIZE as BOX, boxBy, boxesOf, called as boxName, keepBoxes, outline as boxRound, stand as standBox, written, type Box } from './camp/boxes';
import { createBoxes } from './camp/boxesView';
import { clearOut, everything, matching, nameFor, sort } from './loot/sort';
import { butcher, cellAt, choices, heavy, loadOf, loadText, noRoom, type Choice, type Game } from './car/bed';
import { createBedView, createBundles } from './car/bedView';
import { PANELS, SIZE as TRUCK_SIZE, carSolids, fromCar, onCar, panelAt, shut, sits, type Panel } from './car/car';
import { createCarView } from './car/carView';
import { HEAD, Lights, NOSE, headAt, tailAt } from './car/lights';
import { Followed, aside, yields, type Aboard, type Driven } from './car/aboard';
import { aboutCar, carFound, carRows, carTold, type CarNews } from './car/carRows';
import { Drive, STUCK, UNDER, inWay, knock, roadsUnder, stepOut } from './car/drive';
import { lidAhead, rummage, type Place } from './car/glovebox';
import { Fitting, extra, isPart, soft as gentle, tough } from './car/parts';
import { createDust } from './car/dust';
import { createFitView } from './car/fitView';
import { Outside, wideAt } from './car/outside';
import { createCarSounds } from './car/sounds';
import { createMovingCar } from './world/cars/carsView';
import { LEAVES as LEAVES_, Leaving, STORE as STORE_AT, heard, wayOut, wayOutOf } from './world/cars/leaving';
import { LOUD, Wiring } from './car/wires';
import { createWiresModel } from './car/wiresModel';
import { createWiresView } from './car/wiresView';
import { ROOF, keep, newCars, type Laid, type Save, type Stood } from './save/save';
import { Keeper, mayKeep } from './save/keeper';
import { cross } from './save/cross';
import { ROOM, WISH, toRoom } from './net/address';
import { Bot } from './net/bot';
import { giveWay } from './net/room';
import { lasting, type Heard } from './net/room';
import { Together } from './net/together';
import { thingsOf, type Took } from './net/msg';
import { found as rowFor, fuelled, nameOf as namesOf, piecesOf, restOf, simmered, tended as bedAs, type Found } from './world/placed';
import { Same, Shared, equal, type Row, type WayNow } from './world/shared';
import { DISK, HERE, INTENT, ONCE, SAVED, SHELF, STORE } from './world/here';
import { clear as clearSlot, lastSlot, named as inSlot, slotAt, slotsOf, touch, want as wantNext, type Intent } from './save/slots';
import { createSlotsPage } from './menu/slotsPage';
import { DRIVE as DRIVES, GATES, LEAVES, TOLD, TOWNS, WALK as WALKS, gateBy, placeOf, type Gate, type PlaceId } from './world/places';
import { STATE } from './world/names';
import { FLASH, Flash } from './gun/flash';
import { BEAM, GLARE, Torch, wideFor } from './player/torch';
import { FreeFly } from './land/camera/freefly';
import { LIFT, lands } from './player/hover';
import { fpsMeter } from './fps';
import { createLoadingBar } from './loadingBar';
import { cast, scatter, type Solid, type Vec, type World } from './gun/cast';
import { createEffects } from './gun/effects';
import { loadBlades } from './gun/blades';
import { loadGuns } from './gun/guns';
import { Wary, withLines, type Sight } from './gun/ready';
import { Arms, GUARD, GUNS, HELD_IDS, stops, MELEE, AXES, isAxe, isGun, isHafted, type AxeId, strayOf, type GunId, type HeldId, type MeleeId } from './gun/rules';
import { MOD_IDS, PARTS, Rack, benchFor, goesOn, gunWith, onName, swaying, type ModId, type Slot } from './gun/parts';
import { createGunSounds } from './gun/sounds';
import { Swings, catchOf, swingAt, timesOf, wayOf, type Way as Blow } from './gun/swing';
import { SCALE, createViewmodel } from './gun/viewmodel';
import { Feel } from './player/feel';
import { MODS, actionOf, nameOf, type Action } from './player/keys';
import { NEAREST, looseAt, stepsOut, type Moved } from './player/loose';
import { aimed as overSights } from './player/wide';
import { about, tabs } from './menu/rules';
import { EDGE, HOSTS, SHADE, WILD, cattails, patches, picksOf, type Lie, reach as wildBy, growsBy, wildKey, type Growing } from './camp/wild';
import { SEEN as WILD_SEEN, book, createLying, createWild, type Lying as Lies } from './camp/wildView';
import { booksIn } from './camp/counters';
import { EATS, LUMPS, SERVES } from './camp/bait';
import { age, keepsText, named as foods, soon as soonBad } from './loot/spoil';
import { shapeOf, shapeText } from './life/fit';
import { FIRST_HEAVE, heavesIn } from './life/needs';
import { calmWater } from './land/world/textures';
import { PLANT_KINDS } from './land/plants/species';
import { createFull } from './player/full';
import { back, strays } from './menu/back';
import { createSettings } from './player/settings';
import { createMenu, writing } from './menu/menu';
import { HOME, ROCKPORT, aim as aimAt, above, reel, stand, type Shot } from './menu/film';
import { Stance } from './player/stance';
import type { PlayerState } from './player/state';
import { EVERY, Playback, pack as packet } from './player/wire';
import { Figure, loadFigures } from './player/figure';
import { clockText } from './life/needs';
import { HEROES, other, whoOf, type Who } from './friend/duo';
import { FIRST, MANNER } from './friend/companion';
import { createFriend, type Chore as Search } from './friend/friend';
import { Heart, TALKS, reads } from './friend/heart';
import { Memory, SHOP_WORDS, Way as Along, type Kind as LivedKind, type Lived } from './friend/memory';
import { SEATS, Watch, spoken, type Facts, type Moment } from './friend/moments';
import { FEELS } from './friend/mood';
import { STANCE, type Stance as Keeps } from './friend/post';
import { Lookout, spotted } from './friend/lookout';
import { SLIM, TASKS, enough as plenty, type Task } from './friend/tasks';
import { DRESSING, KEEPS_STILL, RAGS, SAYS as TENDS, SEES, STAY, care, dressing } from './friend/care';
import { Nudge, advise, lends, tally, type Deed as Idea, type Helps, type Look } from './friend/advice';
import { FIT as WELL, NEAR, PLACES_A_TRIP, TETHER, WANTS, couldHold, dangers, fits as wanted_, turnedUp, type Want, extra as spareOf, giveOver, goBy, pickPlaces, plan, sum } from './friend/trips';
import { Hold, doing as mateDoing } from './friend/talk';
import { PUT, isOld, oldBarrels } from './world/barrels';
import { GRILL, grateKey, grillKey, grillRound, grillsOf, hooked } from './world/grills';
import { createGrills } from './world/grillsView';
import { createMemorial } from './world/memorialView';
import { stoopsOf } from './world/stoops';
import { BROKEN, LOCKER, PLATE, PRIED, TAKEN, VALVE, axeAt, caseNow, engineOf, glassAt, onEngine, powerAt, rampOf, rampOn, fromTank, waterLeft, yardOf } from './world/station';
import { bare as bareText, goodsIn, shelfName } from './loot/shops';
import { numberOf, onShelves } from './loot/shelves';
import { showsAll } from './world/fittings';
import { BAR, DRAWER, HAD, barOf, drawerOf } from './loot/sawedoff';
import { Kit, START as OUTFIT } from './loot/bags';
import { DRY, ofWorth, Pack, Pockets, ITEMS, SPOTS, placesIn, eaten, hand, item, seedOf, told, called as called_, leaves, type ItemId, type Stack } from './loot/loot';
import { toil, bendTo, bentAt, blowsAt, changed as gained, deedFor, doing, muchAt, type Deed } from './player/deeds';
import { Use } from './player/use';
import { BODY, DEEP, EYE, Walker } from './player/walker';
import { CAMPS, campAt, campSolids, chestBy, chestPlaces, clearing, inCamp, type Camp, type CampChest } from './world/camps';
import { createCamps } from './world/campsite';
import { behindWheel, carPlaces, carSpots, isCar, solidOf, type CarSpot, type Item as Litter } from './world/clutter';
import { groundsOf } from './world/grounds';
import { climbs } from './world/climbs';
import { closures } from './world/closures';
import { closedSigns } from './world/closuresView';
import { roadblock } from './world/roadblock';
import { clearOf } from './world/queue';
import { between, before, doorBy, doorsOf, inDoorway, outOf, slabOf, throughBy, type Door } from './world/doors';
import { lookOfGlass } from './world/leaves';
import { createDoors } from './world/doorsView';
import { createMapModel } from './menu/model';
import { daylightHelper } from './world/daylightClient';
import { createRoomLight, letsIn } from './world/roomLight';
import { paneMaterial } from './world/panes';
import { KNOWS, SINCE, lives, lost as lostToTime, sinceNow, whole } from './world/broken';
import { standing as standingOn } from './world/ruin';
import { BLOW, DOOR, FULL, HAMMER, COST, bang, housed, jobsOf, keepWays, meets, midOf, pry, risk, round as goRound, refund, solidsOf, stand as standAt, wayBy, waysOf, work, type Job as WayJob, type Way } from './world/ways';
import { createWays } from './world/waysView';
import { heart, homeKey, homeName, homesOf, keepHomes, nearestHome, settle as moveIn, shut as allShut } from './life/homes';
import { KEPT_FREE, carries, handOver, laden, loose, packs, pull as pullFrom, settle as fewer_ } from './loot/drop';
import { LEVELS, biteFor, dropBag, lastBag, levelOf, spill, whereTo, type Bag, type LevelId } from './life/level';
import { createBags } from './camp/bagView';
import { ageing, sayBoards } from './life/boards';
import { Raid, clockTo, hoursTo, nightOf, until, warning } from './life/raid';
import { bedNear, insideOf, isWall, roomPlaces, spotBy, type Block, type Inside } from './world/inside';
import { deckOf, onDeck, piers, railPush, walls } from './world/solid';
import { createRooms } from './world/roomsView';
import { loadThings as loadShapes } from './world/things';
import { createTown } from './world/town';
import { silosGround, silosSolids, silosTops } from './world/silos';
import { raiseSilos } from './world/silosView';
import { shown as signs_, visits as visits_ } from './world/groundwork';
import { ownAtEdge } from './world/edge';
import { FIXTURES, fixtureSolids, stays as stillStands, walkGround } from './world/own';
import { putFixtures } from './world/fixturesView';
import type { Canvases } from './world/canvas';
import { marksOf } from './world/marks';
import { createMarks, marksPicture } from './world/marksView';
import { loadTires } from './world/tiresView';
import { weatherMap, wornMaterial } from './world/worn';
import { town as years_ } from './world/age';
import { along, street as streetAt } from './world/plots';
import { createBuilder, type Builder } from './build/builder';
import { furnMesh } from './build/furnishView';
import { createStudio } from './build/studio';
import { CAR, NEEDS, carKey, inWords, isGone, meets as inSight, nearest as nearestOn, stripKey, stripOf, stripStreet, toolFor, withTool, type Strip } from './build/strip';
import { enough as enough_, lacking, payFrom, stockOf, told as listed } from './build/stuff';
import { learnedLine } from './build/plans';
import { SAID, STANDS, STAND_IDS, TABLES, TABLE_IDS, type Stand, type StandId, type TableId } from './camp/craft';
import { cabin, townHouse } from './build/house';
import { farFrom, unkept, spotAt as onTable, WIRED as POWERED, bedBy as cotBy, comfortAt, furn, keepThings, lightAt, packsOf, pointedAt, restedFor, round as aroundIt, shines, solidOf as bulkOf, storeBy, thingOf, townComfort, type Around, type Placed } from './build/furnish';
import { SAT_EYE, seatHigh, seatIn, seatOn, type Seat } from './life/sit';
import { yawOf } from './world/fronts';
import { modelFor } from './world/furniture';
import { LARDER, keepsCold, roomFor } from './world/larder';
import { createLarder } from './world/larderView';
import { createFurniture } from './world/furnitureView';
import { doorBetween, mends, panes, type Room } from './build/siege';
import { CLEAR, NAMES, against, at as spotOn, costOf, into, isRoof, isWall as isWall_, over as overIt, pack as packPieces, unpack, type Piece as Built } from './build/pieces';
import { Color, Euler, Group, Frustum, Matrix4, Quaternion, Sphere, Vector3, type Mesh, type Object3D } from 'three/webgpu';
import { FIT, HOLD, Presses, STILL, Steps, Turning, WIRES, aimed as atEye, choose, helpAt, isSony, moving, padName, read, shakeAt, type Hands } from './player/pad';
import { createHorde, type You } from './zombie/horde';
import { HEARD, SMELLS, struck as inLine } from './zombie/mind';
import { Route } from './zombie/route';
import { glimpse } from './hud/glimpse';
import { createHud, hudPage } from './hud/hud';
import { createHitMarks } from './hud/hitmark';
import { columnsOf, type Does, type Mate } from './friend/menu';
import type { Icon } from './hud/icons';
import { createMateMenu } from './hud/mateMenu';
import { createOrders, type Order } from './hud/orders';
import { createMinimap } from './hud/minimap';
import { GUN_NAMES, dose, driving, hotbar, snack, task } from './hud/rules';
import { also as andAlso, put as putHint, wake as wakeLine } from './hud/words';
import { bedLine } from './life/bedline';
import { bedSays, both } from './life/twobeds';
import { STRIPS, STRIP_HEALS, Wound } from './life/wound';
import { GIVES_UP, LIES, LIFTS, aided, canDo, lies, type Aid, type Mate as MateIs } from './life/aid';
import { createTuner } from './tune/tune';
import type { TryOut } from './tryout';
import { TITLE } from './tune/rules';
import { bowlWith, loadThings, single } from './hud/things';
import { createThumbs, takePictures } from './hud/thumbs';
import { loadLight, phoneProp, propOf } from './gun/props';
import { anchorOf } from './player/anchors';
import { Album, NAME as PHOTOS_KEPT } from './phone/album';
import { News, come, older, poiId, poisOf } from './phone/found';
import { darkOver, drawMap, type Mark as PhoneMark } from './phone/map';
import { phoneModel } from './phone/model';
import { NEAR as BESIDE, SHOT, after, batteryOf, heldAt, keepNotes, lensAt, loadNotes, percent } from './phone/rules';
import { createPhone } from './phone/view';
import { MEALS, mouthful, useFor } from './player/meal';
import { KNOWN, clearing as uncover, fromBefore, newSeen, packed as packSeen, see as seeAt, unpacked, type Seen as Uncovered } from './menu/fog';
import { roadEnds } from './menu/region';
import { createCardPage, createCraftPage, createGearPage, createGoalsPage, createMapPage, createTestPage, createTogetherPage, createWhoPage, type Craftable } from './menu/pages';
import { createArmsPage, weaponName } from './menu/weapons';
import { createMatePage } from './menu/matePage';
import { roadBeacon } from './travel/beacon';
import { AGAIN, asks, atEnd } from './travel/edge';
import { roadFrom, tripHash } from './travel/route';
import { prepareRoad, scenicRoad } from './travel/scenic';
import './style.css';
import './menu/pause.css';

/** You have only just come in by the road. */
const CAME = SAVED?.at;
const fromRoad = roadFrom(location.hash, HERE, CAME !== undefined && !CAME.stay);
const arrivalRoad = fromRoad ? scenicRoad(fromRoad, HERE, true) : null;
/** `?age=0` shows the town as it was before the eighteen years, only in the copy we work on. */
if (import.meta.env.DEV && new URLSearchParams(location.search).has('age')) years_.age = Math.min(1, Math.max(0, Number(new URLSearchParams(location.search).get('age')) || 0));
/** The place you are in. Only its own file is fetched. */
const { AREA: { layout: LAND, plots: PLOTS, bridges: BRIDGES, open: OPEN, trades: TRADED, clutter: LITTER, kit: KIT, years: YEARS, first: BEFORE, sites: SITES } } = await (HERE === 'rockport' ? import('./world/rockport') : import('./world/concrete')).catch((error: unknown) => {
  arrivalRoad?.stop();
  const message = document.getElementById('say')!;
  message.textContent = 'The town could not load. Reload the page to try again.';
  throw error;
});
/** What is still in the streets: some of it was taken apart. */
const KEPT_STANDING = SAVED ? [...SAVED.cars, ...SAVED.boxes, ...SAVED.things, ...SAVED.fires, ...SAVED.rolls, ...unpack(SAVED.built)] : [], CLUTTER = { ...LITTER, items: LITTER.items.filter((i) => !isGone(SAVED?.picked, i.kind, i) && clearOf(i, KEPT_STANDING)) };
/** Big pieces of their own, like the school over the road: they go into the town's meshes, and stop you like the houses do. */
const GROUNDS = groundsOf(SITES ?? [], CLUTTER.items.filter((i) => i.kind !== 'paper').map((i) => i.points), KEPT_STANDING); CLUTTER.more = GROUNDS.draw;
/** Where the travel key goes: the views, then the nearest camp and garden. Kept out of the map's own list, so the land is not made again. */
const STOPS = [...LAND.viewpoints, ...CAMPS.slice(0, 1).map((c) => ({ name: 'The Campsite', pos: { x: c.x + 5 * Math.sin(c.yaw + 0.5), z: c.z + 5 * Math.cos(c.yaw + 0.5), h: 1.7 }, look: { x: c.x, z: c.z, h: 0.7 } })), ...(HERE === 'concrete' ? [{ name: 'The Back Yard', pos: { x: 71, z: 78.6, h: 1.7 }, look: { x: 74.6, z: 81.5, h: 0.4 } }] : [])];
const LOOK = 0.0022, FOV = 68, START = 5;
/** The menus' camera sees a narrower picture (degrees), and the home menu is always at this hour. */
const NARROW = 46, EVENING = 18.8, /** Seen from up there, trees keep their full shape this far (m). */ SHAPES = 130;
/** Seconds to bring the gun up after running, how long an early press of the trigger still counts, and how far you lean (m). */
const RAISE = 0.17, EARLY = 0.3, LEAN = 0.42;
/** How much narrower the view is with the gun at your eye (degrees), and how near a wall has to be for you to lower it (m). */
const ZOOM = 16, CLOSE = 1.05;
/** The driver's eyes, and with your head down at the wires; how long getting in and out takes (s); a knock harder than this hurts (m/s). */
const SEAT = new Vector3(0.415, 1.47, 0.08), BENT = new Vector3(0.415, 1.03, 0.17), WIRED = new Vector3(0.415, 0.915, 0.6), HIPS = new Vector3(0.42, 0.845, -0.03), /** The other seat: your eyes, and your hips. */ BESIDE_ = { eye: new Vector3(-0.415, 1.47, 0.08), hips: new Vector3(-0.42, 0.845, -0.03) }, EASE = 0.75, HARD = 8;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('view'), cover = $('cover'), say = $('say'), place = $('place'), dot = $('dot'), work_ = $('work'), hurt = $('hurt'), marks_ = createHitMarks($('hits')), walk = $<HTMLButtonElement>('walk'), graphics = $<HTMLSelectElement>('graphics');
const ask = new URLSearchParams(location.search), tuner = await createTuner(ask.get('tier'), ask.has('gl')), { tier } = tuner;
graphics.options[0].textContent = `Auto (${TITLE[tuner.auto.tier]})`; graphics.value = tuner.choice; $('chips').textContent = tuner.tip;
/** The older way of drawing, for a computer that shows a broken picture with the new one. Only where there is a choice. */
const safe = $<HTMLSelectElement>('safe'); safe.value = tuner.safe ? 'on' : 'off'; safe.parentElement!.hidden = !tuner.spare;
/** A new look means loading again, which would lose what is not saved: from the pause menu it waits. */
graphics.addEventListener('change', () => { const to = tuner.pick(graphics.value as typeof tuner.choice); if (menu.started) $('later').textContent = to === tier ? '' : 'The new graphics start the next time the game loads.'; else if (to !== tier) location.assign(location.pathname); });
safe.addEventListener('change', () => { tuner.safely(safe.value === 'on'); if (menu.started) $('later').textContent = 'This starts the next time the game loads.'; else location.assign(location.pathname); });

const settings = createSettings($('settings'), $('keys'), import.meta.env.DEV || ask.has('test'));
const full = createFull(() => settings.ways.full === 'on'); settings.onFull(() => full.set()); settings.onKeys(() => menu.turn('keys'));
/** What you last used, for hints that name a button. */
const hands = { pad: false, sony: false };
/** The test tools: always while working on the game, and on the live site with ?test in the address. */
/** The mod menu is there for everybody until the game is let out (Chris wants it hidden then). Its two keys are only for testing. */
/** What you have to find for a tent. */ const POLES = { branch: TENT.branch, rope: TENT.rope };
/** Where the sliders for the rings are kept. */ const RINGS = 'uninvited-dead:rings';
const TESTING = true, TEST_KEYS = import.meta.env.DEV || ask.has('test'); signs_.numbers = TEST_KEYS;
/** Into the world. Set once there is one. */
let enter = () => {}, /** What is still being got ready behind the title, or null. */ leftovers: Promise<unknown> | null = null;
/** Out of whatever you are stuck in, and on. */
let loosen = () => {};
/** In a room you come in as whoever is free. */
let joinIn = () => {};
/** Whoever picks before the last drawings are built: it is kept, and begins as soon as they are (`stands`). Full screen can only be asked for right after a press. */
const awaited: { stands: boolean; go: (() => void) | null } = { stands: false, go: null }, begins = (go: () => void) => { if (awaited.stands) return go(); awaited.go = go; full.again(); menu.hold(); };
/** The game itself leaves the page: nobody is asked then. */
let parting = false; const part = (to?: string) => { parting = true; if (to === undefined) location.reload(); else location.assign(to); };
/** The page loads again for another game. What you pressed answers at once: the page is drawn with it before it goes. */
const reopen = (i: Intent, says: string) => { menu.away(says); if (ONCE) wantNext(ONCE, i); let gone = false; const off = () => { if (!gone) { gone = true; again(); } }; requestAnimationFrame(() => setTimeout(off, 0)); setTimeout(off, 400); };
/** The place a new game goes into, once you have picked one. */
let spot_: number | null = null, /** The last small picture of where you were, and when the next is due (ms). */ shot_: string | null = null, snapAt = 0, /** The world that stands here is from a game that has been deleted. */ stale = false;
/** Another game than the one that stands here, and straight into it. */
const goTo = (slot: number) => (slot === SHELF?.slot && SAVED && !stale ? begins(() => enter()) : reopen({ slot, fresh: null, go: true }, 'Loading your game'));
/** To the page with your games, or to who you are where nothing is kept. */
const games = (fresh: boolean) => { if (!DISK) return menu.choose(); slotsPage.show(fresh); menu.games(fresh); };
const again = () => part(location.pathname + (ask.has('test') ? '?test' : '')), menu = createMenu(cover, { play: () => { if (menu.started) return begins(() => enter()); if (ROOM) return joinIn(); if (!menu.kept) return games(true); const last = stale && DISK ? lastSlot(DISK) : SHELF?.slot ?? null; if (last === null) return begins(() => enter()); goTo(last); }, loose: () => loosen(), fresh: () => games(true), load: () => games(false), quit: again, alone: () => part(location.pathname + toRoom(location.search, null)),
  invite: async () => { const to = `${location.origin}${location.pathname}?room=${ROOM!.code}`; try { await navigator.clipboard.writeText(to); return 'Copied. Send it to your friend'; } catch { return to; } } }, TESTING, ROOM && { far: ROOM.by === 'relay' });
/** What is in each place. Deleting the one this page has loaded leaves its world behind the menu, and nobody can go into it any more. */
const slotsPage = createSlotsPage($('slots'), {
  all: () => (DISK ? slotsOf(DISK) : []), pick: (n, fresh) => { if (!fresh) return goTo(n); spot_ = n; menu.choose(); },
  drop: (n) => { if (!DISK) return; clearSlot(DISK, n); void new Album(inSlot(PHOTOS_KEPT, n)).open(true).then((a) => a.shut()); if (n === SHELF?.slot && SAVED) stale = true; const last = lastSlot(DISK); menu.left(last === null ? null : slotAt(DISK, last).save!.hours); },
});
/** The way into a room, on the home menu. The code you typed last stays in this browser. */
const CODE_KEPT = 'uninvited-dead:room'; createTogetherPage($('together'), (() => { try { return localStorage.getItem(CODE_KEPT) ?? ''; } catch { return ''; } })(), (code, w) => { try { localStorage.setItem(CODE_KEPT, code); } catch { /* then you type it again next time */ } part(location.pathname + toRoom(location.search, code, w)); });

/** No grass coming up through the floor. */
const noGrass = (p: Pt[], out = 0.8) => { const xs = p.map((q) => q.x), zs = p.map((q) => q.z); return { x0: Math.min(...xs) - 1, x1: Math.max(...xs) + 1, z0: Math.min(...zs) - 1, z1: Math.max(...zs) + 1, inside: (x: number, z: number) => sdPolygon({ x, z }, p) < out, gravel: false as const }; };

async function main() {
  if (tuner.no) throw new Error(tuner.no); // before anything big is downloaded
  /** The other player, or null when you play alone. Who is there already decides who you are, so it asks while the rest loads. */
  const together = ROOM && new Together(ROOM, WISH), settled = together?.settle();
  const bar = createLoadingBar($('bar'), say, tier, $('count'));
  bar.at('start');
  if (CAME && !CAME.stay) cover.querySelector('.tag')!.textContent = `On the road to ${TOWNS[HERE].name}`; else if (INTENT?.go) cover.querySelector('.tag')!.textContent = INTENT.fresh ? 'Your new game begins as soon as it is loaded' : 'Loading your game';
  const weather = weatherMap(), worn = wornMaterial(tier, weather), tires = loadTires();
  for (const w of [weather, worn, tires]) w.catch(() => {}); // reported where it is awaited
  const yards = newYards(HERE), beds = yards.flatMap((y) => y.beds);
  const land = await createLandscape({ canvas, tier, same: ROOM !== null, older: tuner.way === 'webgl2', layout: LAND, bare: [...(HERE === 'concrete' ? [noGrass(walkGround(0.16), 0.05)] : []), ...(HERE === 'concrete' && LAND.size > 1700 ? silosGround() : []), ...CAMPS.map(clearing), ...beds.map(earth), ...(LAND.overgrown ? [] : [...OPEN.map((o) => o.plot), ...KIT].map((i) => noGrass(PLOTS[i].p))), ...YEARS.flatMap((y, i) => (y.gone ? [noGrass(PLOTS[i].p, 0)] : [])), ...OPEN.filter((o) => o.plan === 'fire').map((o) => noGrass(rampOn(PLOTS[o.plot].sides[PLOTS[o.plot].front]), 0.1)), ...CLUTTER.items.filter((i) => i.kind !== 'paper').map((i) => (i.look || i.kind === 'dumpster' ? noGrass(i.points, 0.2) : { ...noGrass(i.points, 0.3), gravel: undefined, grass: true as const })), ...GROUNDS.bare, ...ownAtEdge(KEPT_STANDING, LAND.size)], paint: GROUNDS.paint, onProgress: (stage, frac) => { if (stage !== 'shaders') bar.at(stage, frac); } });
  const { camera, renderer, valley, scene } = land;
  const beacons = GATES[HERE].map((gate) => roadBeacon(gate, valley.heightAt)); for (const b of beacons) scene.add(b.object);
  bar.at('town');
  /** What stands round the real places, as long as nobody has put something down there. */
  const REAL = HERE === 'concrete' ? FIXTURES.filter((f) => stillStands(f, KEPT_STANDING)) : [];
  const first = LAND.viewpoints[0], pieces = HERE === 'concrete' ? roadblock(first.pos, first.look, valley.heightAt) : [], closed = closures(LAND.roads ?? [], LAND.size, [...PLOTS.map((p) => p.p), ...CLUTTER.items.filter((i) => i.kind !== 'paper').map((i) => i.points)], valley.heightAt, GATES[HERE]), litter = new Map(CLUTTER.items.map((i) => [i, solidOf(i, valley.heightAt)] as const)), grounds = GROUNDS.solids(valley.heightAt), junk = [...[...litter.values()].flat(), ...REAL.flatMap((f) => fixtureSolids(f, valley.heightAt)), ...CAMPS.flatMap((c) => campSolids(c, valley.heightAt)), ...beds.map((b) => bedSolid(b, valley.heightAt)), ...grounds.solids];
  const spans = BRIDGES.map((bridge) => ({ bridge, deck: deckOf(bridge) })), insides = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, valley.heightAt)), /** The way up to the engines' doors, and what stands beside it. */ ramp = rampOf(insides, valley.heightAt), yard = [...yardOf(insides, valley.heightAt), ...(HERE === 'concrete' ? silosTops() : [])], engine_ = engineOf(insides), open = new Map(OPEN.map((o, i) => [o.plot, insides[i]])), kitHomes = KIT.map((i, n) => ({ ...townHouse(PLOTS[i], YEARS[i].age, /* the first home is always a good one */ n ? YEARS[i].fate : 'kept'), seed: PLOTS[i].seed })), /** The storeys of the houses made of the kit. Their walls are the kit's. */ storeys = kitHomes.flatMap((h) => h.rooms), rooms = [...insides, ...storeys], storeyOf = new Map<Inside, number>(kitHomes.flatMap((h) => h.rooms.map((s, i) => [s, i] as const))), heartOf = (s: Inside, b: Block) => s.at((b.x0 + b.x1) / 2, (b.d0 + b.d1) / 2);
  for (const s of rooms) for (const b of s.blocks) if (!isWall(b) && isGone(SAVED?.picked, b.what, heartOf(s, b), storeyOf.get(s))) b.gone = true;
  const blocks = rooms.flatMap((s) => s.blocks.filter((b) => !b.gone && (b.what !== 'boards' || s.plan === 'store') && !(isWall(b) && storeys.includes(s))).map((b) => ({ s, b, points: s.outline(b) }))),
    kit_ = new Set(KIT), /** The buildings nobody can go into, and what is left of the ones that are gone. */ remains = standingOn(PLOTS, YEARS, (i) => open.has(i) || kit_.has(i), valley.heightAt), big = HERE === 'concrete' ? silosSolids() : [], houses = walls([...remains.walls, ...big.map((s) => s.points), ...blocks.filter(({ b }) => b.y0 < 1.6 && (isWall(b) || b.what === 'boards')).map(({ points }) => points)]), posts = walls(spans.flatMap((s) => piers(s.deck, valley.heightAt).map((p) => p.points)));
  /** What stands in the rooms can be climbed; the walls cannot. */
  const tops = climbs([...blocks.filter(({ b }) => !isWall(b) && b.what !== 'boards').map(({ s, b, points }) => ({ points, y0: s.floor + b.y0, y1: s.floor + b.y1 })), ...pieces, ...closed, ...junk, ...grounds.mesh, ...remains.tops, ...yard]);
  /** Everything made of the building kit: your own, and the town's. */
  let built: Builder | null = null;
  /** The trucks are solid too, and move their parts. */
  let truckTops = climbs([]), boxTops = climbs([]), rideTops: typeof truckTops | null = null, theirTops: typeof truckTops | null = null; // the one you are in moves, and so does the one the other player drives
  /** The building you can go into that this spot is in or on the step of, if any. */
  const insideAt = (x: number, z: number) => insides.find((s) => { const p = s.into(x, z); return p.x > -1 && p.x < s.W + 1 && p.d > -2 && p.d < s.D + 2; });
  /** The bridge over this spot, if feet this high are up on it and not underneath. */
  const deckAt = (x: number, z: number, feet: number) => { const y = Math.max(...spans.map((s) => onDeck(s.deck, x, z))); return feet > y - 1.2 ? y : -Infinity; };
  const ambience = createAmbience(land); // opening the sound takes half a second, while the pictures come in
  await tires; // some lie in the streets
  /** The doors, and the shut ones as walls. */
  let shutDoors = walls([]);
  /** Out of the houses, the bridges' rails, and (down below) their piers. */
  const push = (x: number, z: number, r: number, feet = Infinity, /** The trucks that are being driven: both, only the other player's, or none. */ ride: boolean | 'theirs' = true) => {
    let p = { x, z }, moved = false;
    const go = (to: { x: number; z: number } | null) => { if (to) { p = to; moved = true; } };
    go(houses(x, z, r)); go(shutDoors(p.x, p.z, r));
    for (const t of [tops, stoopRails, boxTops, truckTops, ride === true ? rideTops : null, ride ? theirTops : null]) if (t) go(t.push(p.x, p.z, r, feet === Infinity ? -Infinity : feet));
    if (built) go(built.stand.push(p.x, p.z, r, feet === Infinity ? -Infinity : feet));
    for (const s of spans) go(railPush(s.deck, p.x, p.z, r, feet));
    if (deckAt(p.x, p.z, feet) === -Infinity) go(posts(p.x, p.z, r));
    return moved ? p : null;
  };
  /** Puts you where you once stood, on the same floor of it. */
  const putBack = (p: Stood) => { player.place(p.x, p.z, p.yaw, 0); if (p.y === undefined) return; const f = floorAt(p.x, p.z, p.y + 0.4); player.y = Math.max(f, Math.min(p.y, f + 3)); };
  /** The steps in front of the doors, once the town is drawn. */
  let stoops = stoopsOf([]), stoopRails = climbs([]);
  const standsOn = GROUNDS.floor(valley.heightAt), floorAt = (x: number, z: number, feet = Infinity) => Math.max(valley.heightAt(x, z), deckAt(x, z, feet), standsOn(x, z, feet), stoops.at(x, z), insideAt(x, z)?.floorAt(x, z) ?? -Infinity, ramp?.at(x, z) ?? -Infinity, built?.stand.floorAt(x, z, feet) ?? -Infinity);
  lookOfGlass(scene.environment!, await weather);
  const canvases: Canvases = { walls: new Map(), poles: [] }, town = createTown(PLOTS, open, spans, valley.heightAt, await worn, paneMaterial(scene.environment!, await weather, null), TRADED, pieces, { ...CLUTTER, left: CLUTTER.left?.filter((d) => !('plot' in d) || (valley.waterDepthAt(d.x, d.z) <= 0 && !valley.trunksNear(d.x, d.z, d.long / 2).length)), items: [...CLUTTER.items, ...(engine_ ? [engine_] : [])] }, closed, kit_, await weather, YEARS, canvases, HERE === 'concrete' ? [raiseSilos(valley.heightAt), putFixtures(REAL, valley.heightAt)] : []); scene.add(closedSigns(closed)); stoops = stoopsOf(town.stoops); stoopRails = climbs(stoops.rails);
  bar.at('streets'); const scrawls = createMarks([...marksOf({ plots: PLOTS, roads: LAND.roads ?? [], first: BEFORE, bridges: BRIDGES, years: YEARS, canvases, trades: TRADED, taken: [...CLUTTER.items.filter((i) => i.kind !== 'paper'), ...pieces, ...closed, ...grounds.solids].map((i) => i.points), groundAt: valley.heightAt, field: HERE === 'concrete' }), ...GROUNDS.marks(valley.heightAt)], valley.heightAt, await marksPicture(tier), await weather); scene.add(scrawls.object); canvases.walls.clear(); town.settled(); // what is bare where is a lot of numbers, and nobody asks again
  const [camps, shapes_] = await Promise.all([createCamps(valley.heightAt, await worn), loadShapes()]), roomsDrawn = createRooms([...insides.map((s, i) => ({ s, seed: PLOTS[OPEN[i].plot].seed })), ...kitHomes.flatMap((h) => h.rooms.map((s, i) => ({ s, seed: h.seed + i * 77 })))], await worn, shapes_), furniture = await createFurniture(rooms), garden = await createGarden(yards, valley.heightAt, land.plantLight);
  const store = STORE, saved = SAVED;
  /** You began, or begin now, at the grocery store. Whoever began at the old bridge stays there. */ const atStore = HERE === 'concrete' && (saved ? saved.store === true : !CAME);
  if (saved) { land.clock.hours = saved.hours; land.setHour(land.clock.hour); } else land.setHour(Number(ask.get('hour') ?? 8));
  bar.at('doors'); const doors = doorsOf(insides, saved?.doors), doorsDrawn = createDoors(doors, await worn);
  /** Whether somebody lives in the building on a plot, going by the save: then no window there breaks that the save says nothing about (`broken.ts`). */
  const livedIn = (plot: number) => !!saved && lives(PLOTS[plot].p, saved), brokenAt = OPEN.map((o) => YEARS[o.plot]);
  const ways = waysOf(insides, doors, saved?.ways, OPEN.map((o, i) => (livedIn(o.plot) ? undefined : brokenAt[i]))), wayAt = new Map(ways.map((w) => [w.key, w])), waysDrawn = await createWays(ways, await worn, valley.heightAt, (w) => lostToTime(brokenAt[insides.indexOf(w.s)], ...midOf(w))), raid = new Raid(saved?.stood, LEVELS[levelOf(saved?.level)].horde, saved?.tier), within = (p: Vec) => housed(insides, p), waysIn = new Map(insides.map((s) => [s, ways.filter((w) => w.s === s)]));
  const roomLight = createRoomLight(land.indoors, rooms, letsIn(rooms, ways, doors, () => built?.all ?? kitHomes.flatMap((h) => h.pieces)), daylightHelper()), /** Where the sun is, and how strong. */ sunAt = () => { const s = sunDirection(land.clock.hour); return { ...s, power: Math.max(0, Math.min(1, s.y * 6)) }; };
  scene.add(town.object, roomsDrawn.object, furniture.object, camps.object, garden.object, doorsDrawn.object, waysDrawn.object, waysDrawn.hands); land.soon(town.object, roomsDrawn.object, furniture.object, camps.object, garden.object, doorsDrawn.object);
  camera.fov = FOV;
  window.addEventListener('resize', land.resize);
  const lost = renderer.onDeviceLost.bind(renderer);
  renderer.onDeviceLost = (info) => { lost(info); tuner.lost(); void renderer.setAnimationLoop(null); fail(new Error('The graphics chip stopped responding. Reload the page: the game starts lighter then.')); };

  /** The world as somebody's feet find it. */
  /** `ride`: whether the truck you are driving counts. It must not for what it has just hit, or the hood throws them into the sky. */
  const groundFor = (who: () => Walker, ride = true) => ({
    ...valley, wallPush: (x: number, z: number, r: number, feet?: number) => push(x, z, r, feet, ride), heightAt: floorAt, roofAt: (x: number, z: number, feet: number) => Math.min(insideAt(x, z)?.roofAt(x, z, feet) ?? Infinity, built?.stand.roofAt(x, z, feet) ?? Infinity), topAt: (x: number, z: number, most: number) => Math.max(built?.stand.topAt(x, z, most) ?? -Infinity, tops.topAt(x, z, most), boxTops.topAt(x, z, most), truckTops.topAt(x, z, most), (ride && rideTops?.topAt(x, z, most)) || -Infinity, (ride && theirTops?.topAt(x, z, most)) || -Infinity),
    waterDepthAt: (x: number, z: number) => (deckAt(x, z, who().y) > valley.heightAt(x, z) ? 0 : valley.waterDepthAt(x, z)),
  });
  const player: Walker = new Walker(groundFor(() => player));
  // the guns reload from the pack, which starts with a little
  let hordes = saved?.hordes ?? 0;
  const pack = new Kit(saved ? saved.worn : OUTFIT, extraPlaces(hordes)), using = new Use();
  pack.load(saved?.pack ?? [{ id: 'rounds', n: 24 }, ...BROUGHT]); if (saved && !saved.kitted) for (const id of ['tarp', 'sleepbag', 'skillet', 'cookpot'] as const) pack.add({ id, n: 1 }); // a game from before you had them
  /** What there is to cut wood with in a pack: the hatchet first, it is quicker in the hand. */
  const axeIn = (p: Pack): AxeId | null => AXES.find((id) => p.count(id)) ?? null;
  /** What you have done of what there is to do. */
  const done_ = new Set<GoalId>(saved?.done ?? []), did = (g: GoalId) => { if (done_.has(g)) return; done_.add(g); const more = BUILDING ? learnedLine(g) : ''; setTimeout(() => { sign(`Done: ${GOALS[g].title}`); if (more) say2(`New in the build menu: ${more}`); }, 900); };
  let blades_!: Awaited<ReturnType<typeof loadBlades>>; const rack = new Rack(saved?.fitted), arms = new Arms(pack.spare(), () => pack.blades(), rack, () => pack.guns()), /** Your companion's, with your parts on it if you gave them yours. */ mates = (id: MeleeId) => (pack.count(id) ? MELEE[id] : rack.blade(id)), gun = createViewmodel(...await Promise.all([loadBlades().then((b) => (blades_ = b)), loadGuns()])), effects = createEffects(floorAt), sounds = createGunSounds(), carSounds = createCarSounds(), wiresView = createWiresView($('wires')), fitView = createFitView($('fit'));
  if (!saved) arms.ammo.shotgun = 0; else { Object.assign(arms.ammo, saved.ammo); if (arms.has(saved.held)) arms.id = saved.held; }
  /** How hard this playthrough is, and the bags you dropped in it. */
  let level = levelOf(saved?.level); const hard = () => LEVELS[level], bags: Bag[] = [...(saved?.bags ?? [])], bagsDrawn = createBags((id) => camps.things.get(id), (x, z, feet) => floorAt(x, z, feet)), /** Those the other player dropped. */ theirBags = new WeakSet<Bag>(); scene.add(bagsDrawn.object);
  const solids: Solid[] = [...remains.solids, ...big, ...blocks.map(({ s, b, points }) => ({ points, y0: s.floor + b.y0, y1: s.floor + b.y1, wood: !isWall(b) && b.what !== 'rig' })), ...pieces.map((p) => ({ points: p.points, y0: p.y0, y1: p.y1, wood: p.layer !== 'concrete' })), ...closed.map((p) => ({ points: p.points, y0: p.y0, y1: p.y1, wood: p.kind !== 'barrier' })), ...junk.filter((s) => !(s as Solid).wire), ...yard, ...grounds.hard];
  const world: World = { solids, heightAt: floorAt, trunksNear: valley.trunksNear };
  let built_ = new Set<Solid>();
  const rebuilt = () => { const now = built!.solids; world.solids = [...world.solids.filter((s) => !built_.has(s)), ...now]; built_ = new Set(now); };
  /** Why nothing can be built on a spot, or null. */
  const taken = (x: number, z: number, y: number, r: number): string | null => {
    const low = Math.min(y, valley.heightAt(x, z) + 0.1), hit = (t: { push(x: number, z: number, r: number, feet?: number): Pt | null }) => t.push(x, z, 0.05, low) !== null || t.push(x, z, 0.05, y) !== null;
    if (valley.waterDepthAt(x, z) > 0.3) return 'Not in the water';
    const stem = valley.trunksNear(x, z, r).find((t) => t.top > y - 0.05 && Math.hypot(t.x - x, t.z - z) < r + t.r); if (stem) return stem.top === Infinity ? 'A tree is in the way' : 'A rock or a log is in the way';
    return deckAt(x, z, y + 1) > -Infinity || houses(x, z, 0.05) || shutDoors(x, z, 0.05) || hit(tops) || hit(boxTops) || hit(truckTops) ? 'Something is in the way' : null;
  };
  /** Your storage boxes: solid, and standing on whatever is under them now. */
  const boxes: Box[] = boxesOf(saved?.boxes), boxesDrawn = createBoxes((b) => (b && 'id' in b && b.id !== 'wood_box' ? new Group() : camps.copy('storage_chest')), camps.fill, (b) => (b && 'id' in b ? { y: furn((b as Placed).id).tag!, z: furn((b as Placed).id).z1 } : null)), /** All that can have a label on it. */ tagged = () => [...boxes, ...placed_.filter((p) => furn(p.id).tag !== undefined)]; let boxed_ = new Set<Solid>(); scene.add(boxesDrawn.object);
  /** Furniture and whatever else you put somewhere (`build/furnish.ts`). What holds things opens like a box, and a stove has a fire of its own. */
  /** Out of the crafting menu, marked out, and not all of it is there yet. */ const sites: Site[] = (saved?.sites ?? []).map((s) => ({ ...s, has: { ...s.has } }));
  const placed_: Placed[] = (saved?.things ?? []).map(unkept), holding = (): Box[] => [...boxes, ...placed_.filter((p): p is Placed & { pack: Pack; label: string } => !!p.pack)], stoves = () => placed_.filter((p): p is Placed & Fire => furn(p.id).does === 'stove');
  bar.at('things'); const things = await loadThings(); ownBag(things.get('sleepbag')!); const /** A propane tank as it stands (m). */ TANKED: [number, number, number] = [0.31, 0.46, 0.31];
  /** The one generator there is: in the fire station, until you take it. Null: it is in another town. In a save from before Dec 31, 2026 it stays in the workshop or wherever you put it, with its can of gas. */
  const power: { g: Generator | null; can: { x: number; y: number; z: number; yaw: number } | null; pulls: number; call: number; hours: number } = (() => {
    const shop = HERE === 'concrete' ? insides.find((s) => s.plan === 'workshop') : undefined, put = (x: number, d: number, yaw: number) => { const p = shop!.at(x, d); return { x: p.x, y: shop!.floor, z: p.z, yaw }; }, kept = saved?.power, fresh_ = powerAt(insides);
    return { g: kept ? (kept.held || kept.place === HERE ? kept : null) : fresh_ ? { ...fresh_, left: 0, on: false, held: false, propane: true } : null, can: shop && !saved?.picked['gas:first'] && kept && !kept.propane ? put(3.05, 0.55, yawOf(shop.front) + 0.5) : null, pulls: 0, call: 0, hours: land.clock.hours };
  })(), powerDrawn = createPower(sized(things.get('generator')!, [POWER.long, POWER.high, POWER.deep]), sized(things.get('gas')!, [0.33, 0.47, 0.17]), inOne(sized(things.get('propaneTank')!, TANKED))); scene.add(powerDrawn.object);
  /** Grills behind some of the houses, with a tank on most of them, and the axe on the wall of the fire station. */
  const grills = HERE !== 'concrete' ? [] : grillsOf(PLOTS, (x, z) => valley.waterDepthAt(x, z) <= 0 && !valley.trunksNear(x, z, 1).length && !CLUTTER.items.some((i) => Math.hypot(i.x - x, i.z - z) < 7 && sdPolygon({ x, z }, i.points) < 0.7) && !insides.some((s) => { const p = s.into(x, z); return s.doors.some((d) => Math.hypot(p.x - (d.hole.from + d.hole.to) / 2, p.d - d.d) < 2.4); }) && Math.abs(valley.heightAt(x + 0.5, z) - valley.heightAt(x - 0.5, z)) + Math.abs(valley.heightAt(x, z + 0.5) - valley.heightAt(x, z - 0.5)) < 0.36).map((g) => ({ ...g, y: valley.heightAt(g.x, g.z) }));
  const grillsDrawn = createGrills(grills, sized(things.get('propaneTank')!, TANKED), (g) => hooked(g, picked)), axeOn = axeAt(insides), memorial = createMemorial(axeOn, gun.guns.fireaxe, insides.find((s) => s.plan === 'fire')?.floor ?? 0); scene.add(grillsDrawn.object, memorial.object); memorial.show(caseNow(new Map(Object.entries(saved?.picked ?? {}))));
  const reboxed = () => {
    if (power.g && !power.g.held) power.g.y = floorAt(power.g.x, power.g.z, power.g.y + 0.5);
    for (const b of boxes) b.y = floorAt(b.x, b.z, b.y + 0.5);
    const now: Solid[] = [...boxes.map((b) => ({ points: boxRound(b), y0: b.y, y1: b.y + BOX.high, wood: true })), ...placed_.flatMap((p): Solid[] => (p.id === 'tent' ? sidesOf(p) : [bulkOf(p)].filter((s) => s !== null))), ...grills.map((g) => ({ points: grillRound(g), y0: g.y, y1: g.y + GRILL.high, wood: false }))]; if (power.g && !power.g.held) now.push({ points: powerRound(power.g), y0: power.g.y, y1: power.g.y + POWER.high, wood: false }); world.solids = [...world.solids.filter((s) => !boxed_.has(s)), ...now.filter((s) => !s.wire)]; boxed_ = new Set(now); boxTops = climbs(now); boxesDrawn.show(tagged());
  };
  /** No grass or bushes come up through a floor. They are back when it goes. */
  const bareUnder = (list: Built[], on = true) => { for (const p of list) if (p.kind === 'foundation' && !p.town) { const o = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => spotOn(p, (u * p.w) / 2, (v * p.d) / 2)); const b = noGrass(o, 0.3); land.wear({ ...b, x0: b.x0 - 1, x1: b.x1 + 1, z0: b.z0 - 1, z1: b.z1 + 1, bushes: (x, z) => sdPolygon({ x, z }, o) < 1.5 }, on); } };
  /** And none through what stands on it, or a rug. */
  const mown_ = new Map<string, { p: Pt[] }>(), mown = () => {
    const now = new Map(placed_.filter((p) => { const q = furn(p.id); return q.fit === 'floor' && (q.x1 - q.x0) * (q.z1 - q.z0) > 0.2 && Math.abs(p.y - valley.heightAt(p.x, p.z)) < 0.08; }).map((p) => [`${p.id} ${p.x.toFixed(2)} ${p.z.toFixed(2)} ${p.yaw.toFixed(2)}`, { p: aroundIt(p, 0.04) }])), wear = (o: Pt[], on: boolean) => { const b = noGrass(o, 0.02); land.wear({ ...b, x0: b.x0 - 1, x1: b.x1 + 1, z0: b.z0 - 1, z1: b.z1 + 1, bushes: (x, z) => sdPolygon({ x, z }, o) < 0.9 }, on); };
    for (const [k, v] of mown_) if (!now.has(k)) { wear(v.p, false); mown_.delete(k); } for (const [k, v] of now) if (!mown_.has(k)) { wear(v.p, true); mown_.set(k, v); }
  };
  /** Whatever you build with comes out of your pack, your companion's, and your boxes near by. */
  const stores = () => [pack, ...(friend.trek ? [] : [friend.mind.pack]), ...holding().filter((b) => Math.hypot(b.x - player.x, b.z - player.z) < 30).map((b) => b.pack)];
  /** The world as whoever puts furniture somewhere needs to know it. */
  const stem = (x: number, z: number, r: number, feet: number): Pt | null => { const t = valley.trunksNear(x, z, r).find((q) => q.top > feet && Math.hypot(q.x - x, q.z - z) < r + q.r); if (!t) return null; const d = Math.hypot(x - t.x, z - t.z) || 1, k = (r + t.r) / d; return { x: t.x + (x - t.x) * k, z: t.z + (z - t.z) * k }; };
  const mine_ground = groundFor(() => player), around: Around = {
    cast: (o, d, far) => cast(o, d, far, world), floor: floorAt, top: (x, z, most) => Math.max(floorAt(x, z, most), mine_ground.topAt(x, z, most)), push: (x, z, r, feet) => push(x, z, r, feet) ?? stem(x, z, r, feet), over: (x, z, feet) => mine_ground.roofAt(x, z, feet),
    doors: (x, z, r) => [...doors.map((o) => o.s.at((o.hole.from + o.hole.to) / 2, o.d)), ...built!.all.filter((p) => p.kind === 'door' || p.kind === 'arch')].filter((p) => Math.hypot(p.x - x, p.z - z) < r),
    wet: (x, z) => inWater(x, z) > 0.02,
  };
  /** The kinds of comfort where you stand: what you put there, and what the room had already. */
  const cosyHere = () => { const s = insideAt(player.x, player.z), near = kitHomes.flatMap((h) => h.rooms).filter((r) => Math.hypot(r.at(r.W / 2, r.D / 2).x - player.x, r.at(r.W / 2, r.D / 2).z - player.z) < 7); return comfortAt(placed_, player, [...(s ? townComfort(s) : []), ...near.flatMap(townComfort)]); };
  const wornNow_ = await worn;
  /** A save from before the windows broke: the houses somebody lives in stay the way they were. */
  const wholeStill = saved && !sinceNow(saved.houses) ? Object.assign({}, ...kitHomes.map((h, n) => (livedIn(KIT[n]) ? whole(h.pieces) : {}))) : {};
  bar.at('camp'); built = await createBuilder($('build'), $('book'), kitHomes.map((h) => h.pieces), unpack(saved?.built), unpack(saved?.plans), { ...wholeStill, ...saved?.houses }, wornNow_, createStudio(renderer), {
    land: { heightAt: valley.heightAt, taken }, pack, say: (t) => say2(t), knock: (up) => { if (up) { sounds.nail(); hammered = performance.now() + 700; feel.kick(0.004, 0); } else sounds.crack(0.5); },
    changed: (list) => { rebuilt(); const gone = list.filter((p) => !built!.all.includes(p)); if (gone.length) { bareUnder(gone, false); bareUnder(built!.all.filter((p) => gone.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 6))); } else bareUnder(list); for (const p of list) route.forget(p.x, p.z, 4.5); if (boxes.length) reboxed(); },
    keys: () => ({ put: keyFor('fire'), down: keyFor('aim'), turn: hands.pad ? keyFor('swap') : 'Wheel', menu: keyFor('reload'), snap: keyFor('make'), copy: keyFor('bash'), hammer: keyFor('search'), look: keyFor(hands.pad ? 'melee' : 'leanLeft'), paint: keyFor(hands.pad ? 'heal' : 'leanRight'), change: keyFor(hands.pad ? 'medicine' : 'heal'), undo: keyFor(hands.pad ? 'eat' : 'crawl'), redo: hands.pad ? keyFor('phone') : `${keyFor('run')} + ${keyFor('crawl')}`, out: keyFor('build') }),
    mark: () => sounds.scuff(), tick: () => sounds.click(), done: done_, holds: (what) => on(what === 'put' ? 'fire' : 'search'),
    stock: () => stockOf(stores()), pay: (c) => payFrom(stores(), c),
    tool: () => pack.count('hammer') > 0 || (!friend.trek && friend.mind.pack.count('hammer') > 0),
    prop: () => { const a = apartAt(); return a && { name: a.strip.name, about: a.no && !(built!.free && a.tool === null) ? a.no : inWords(a.strip.gives), can: !a.no || (built!.free && a.tool === null) }; },
    helper: () => (friend.mind.met && !friend.trek && !friend.aboard && friend.mind.down === null && Math.hypot(friend.walker.x - player.x, friend.walker.z - player.z) < 45 ? NAME : null),
    manned: (p) => [player, ...(friend.trek ? [] : [friend.walker]), ...(together && twin.object.visible ? [apart] : []), ...horde.all.filter((k) => k.here && k.mind.state !== 'dead').map((k) => k.walker)].some((w) => overIt(p, w.x, w.z, 0.33) && (p.kind === 'foundation' ? p.y - w.y > 0.5 : p.kind === 'floor' || p.kind === 'slope' || p.kind === 'ridge' ? w.y < p.y - 0.1 && w.y > p.y - 1.9 : Math.abs(w.y - p.y) < 2)),
    things: placed_, shapes: shapes_, around, me: () => player, flames: camps.flames, hours: () => land.clock.hours, power: () => (power.g?.on ? power.g : null), lamps: (l) => land.indoors.lamps(l), exposure: () => renderer.toneMappingExposure, furnished: (list) => { reboxed(); mown(); for (const p of list) route.forget(p.x, p.z, 2.5); }, cosy: () => { const n = cosyHere().size; return { n, rested: restedFor(n) }; },
    fell: (list) => { reboxed(); const all = take(list.flatMap((p) => [...Object.entries(furn(p.id).cost).map(([id, n]) => ({ id: id as ItemId, n: n! })), ...(p.pack?.stacks ?? [])])); say2(`${list.length > 1 ? 'What hung there' : `The ${furn(list[0].id).name.toLowerCase()}`} came down with it. You have the parts${all ? '' : FULL_}`); },
  });
  if (HERE === 'concrete' && !saved?.picked?.[PUT]) for (const b of oldBarrels(insides, (x, z) => !push(x, z, 0.55) && !insideAt(x, z) && valley.waterDepthAt(x, z) <= 0)) placed_.push(thingOf('barrel', { ...b, y: floorAt(b.x, b.z) }));
  rebuilt(); reboxed(); built.home.redraw(); mown(); 
  /** What lies there comes down onto whatever is under it, when what it lay on is gone. True if anything moved. */
  let rest_ = 0; const downTo = (near = Infinity) => { let did = false; for (const b of bags) { if (Math.hypot(b.x - player.x, b.z - player.z) > near) continue; const y = Math.max(floorAt(b.x, b.z, b.y + 0.5), mine_ground.topAt(b.x, b.z, b.y + 0.1)); if (Math.abs(y - b.y) > 0.02) { b.y = y; did = true; } } return did; };
  downTo(); bagsDrawn.show(bags); /* the ground may lie a little differently than when you saved */ bareUnder(built.all); town.object.add(built.object); scene.add(built.ghost);
  /** Every El Cajon on the map, and the one nearest to you. */
  const trucks = (saved?.cars ?? newCars(HERE)).map((car) => ({ car, opened: shut(), seat: sits(car, floorAt), /** Where it was parked last, for whoever plays with you. */ rest: { x: car.x, z: car.z, yaw: car.yaw } })), laid: Laid[] = [...(saved?.laid ?? [])];
  /** Stands in for the nearest truck where there is none: too far off to do anything with. */
  const nowhere: (typeof trucks)[number] = (() => { const car = { ...newCars()[0], x: 1e5, z: 1e5 }; return { car, opened: shut(), seat: { ahead: 0, across: 0, y: 0 } as unknown as ReturnType<typeof sits>, rest: { x: 1e5, z: 1e5, yaw: 0 } }; })();
  let own_ = new Set<Solid>();
  const nearest = () => { let by = trucks[0] ?? nowhere, far = Infinity; for (const t of trucks) { const d = Math.hypot(player.x - t.car.x, player.z - t.car.z); if (d < far) [by, far] = [t, d]; } return { by, far }; };
  /** Again after a door opens or shuts. */
  let slabs_ = new Set<Solid>();
  const redoor = () => { roomLight.changed(); const now: Solid[] = [...doors.filter((o) => !o.open).map(slabOf), ...ways.flatMap(solidsOf)]; shutDoors = walls(now.map((s) => s.points)); world.solids = [...world.solids.filter((s) => !slabs_.has(s)), ...now]; slabs_ = new Set(now); };
  redoor();
  /** Again after one moves, or its tailgate does. */
  const restand = () => { const now = trucks.filter((t) => t !== towed?.t && !(ride?.own && ride.t === t)).flatMap((t) => { t.seat = sits(t.car, floorAt); return carSolids(t.car, t.seat, t.opened).map((s) => ({ ...s, clean: true })); }); truckTops = climbs(now); world.solids = [...world.solids.filter((s) => !own_.has(s)), ...now]; own_ = new Set(now); };
  /** The truck you are sitting in. `wiring`: until it runs. `turned`: where you look from the seat. */
  type Truck = (typeof trucks)[number];
  type Ride = { t: Truck; /** Null: you sit beside whoever drives, or beside nobody. */ own: Drive | null; drive: Driven; engine: boolean; wiring: Wiring | null; turned: { yaw: number; pitch: number }; /** How far your head is down at the wires, 0 to 1. */ bent: number; /** Until the door shuts, and how long the keys are still shown for (s). */ door: number; shown: number; /** How far off it is heard now (m). */ loud: number; fright: number };
  let ride: Ride | null = null, stopping = false; const lights = new Lights();
  /** The truck the other player drives. `fresh`: word of where it was parked came while it still rolled here. */
  let towed: { t: Truck; drive: Followed; engine: boolean; lit: boolean; stopping: boolean; fresh: boolean } | null = null;
  restand();
  let guarding = false;
  const wants = { guard: false, fire: false, reload: false, swap: false, bash: false, pick: null as GunId | 'melee' | null, aim: false }, nothing = () => { wants.fire = wants.reload = wants.swap = wants.bash = false; wants.pick = null; }, ahead = new Vector3(), from = new Vector3(), side = new Vector3(), brass = new Vector3();
  const dust = createDust(), outside = new Outside(); /** You like to see it from outside; the wires you always see from the seat. */ let outer = false;
  const out = () => outer && ride !== null && ride.wiring === null;
  scene.add(gun.object, effects.object, dust.object);
  // bodies: your own, only for when you fall, and your double, who gets the same packets another computer would
  bar.at('people');
  const [her, him] = await Promise.all((['her', 'him'] as const).map((w) => loadFigures(`players/${w}`, HEROES[w].tall))), heroes = { her, him }, lying = { at: new Vector3(), facing: new Quaternion() };
  /** Which of the two you play, and what the other one is called. */
  let who: Who = settled ? await settled : whoOf(saved?.who), NAME = HEROES[other(who)].name;
  /** Where the other player stands, as far as the ground under them goes. */
  const apart: Walker = new Walker(groundFor(() => apart));
  const body = () => heroes[who](groundFor(() => player), gun.guns), second = () => (together ? heroes[other(who)](groundFor(() => apart), gun.guns) : body());
  let mine = body(), twin = second();
  mine.object.visible = twin.object.visible = false;
  scene.add(mine.object, twin.object);
  let me: PlayerState | null = null, seen: { x: number; z: number; back: Playback; sent: number; now: number } | null = null, told_ = 0;
  const bodies = (dt: number) => {
    if (!me) return;
    if (me.down && !mine.doll) mine.update({ ...me, down: false }, 0); // nobody sees it while you are up, so it still stands where it last was: first to where you are
    if (me.down || mine.doll) mine.update(me, dt);
    const seated = out() && !down && !fly;
    if (seated && !filming()) { const { view } = truckViews[trucks.indexOf(ride!.t)]; if (ride!.own) mine.sit(view.object, HIPS, dt, { at: view.steering, turned: ride!.drive.steer }); else mine.sit(view.object, BESIDE_.hips, dt); }
    mine.object.visible = seated;
    if (together) return meeting(dt, me);
    if (!seen) return;
    seen.now += dt;
    if (seen.now - seen.sent >= EVERY) { // they stand across from you, and do everything the other way round
      seen.sent = seen.now;
      const x = seen.x * 2 - me.x, z = seen.z * 2 - me.z;
      seen.back.push(JSON.parse(JSON.stringify(packet({ ...me, x, z, y: floorAt(x, z, me.y + 0.5) + me.y - floorAt(me.x, me.z, me.y + 0.1), yaw: me.yaw + Math.PI }))), seen.now);
    }
    const s = seen.back.at(seen.now);
    if (s) { twin.object.visible = true; twin.update(s, dt); }
  };
  /** The two of you: what goes out, what comes in, and them where they are now. */
  let bot: Bot | null = null, greeted = false, /** What was last said about the line. */ line_ = '';
  const roomLine = () => { const t = together!, me_ = `${t.wish && t.wish !== who ? `${HEROES[t.wish].name} is taken, so you` : 'You'} are ${HEROES[who].name}`; return t.why || (t.room.peer ? `${me_}. ${NAME} is here already.` : t.place.by === 'bot' ? `${me_}. A pretend ${NAME} walks about with you.` : t.place.by === 'windows' ? `${me_}. Open this same address in a second window: that one is ${NAME}.` : `${me_}. The room code is ${t.place.code}. Your friend types the same one, or opens your link.`); };
  /** Their shot, as it looks from here: the streak, a puff, and the mark it leaves. It hurts nothing in your game. */
  const theirShot = () => {
    const s = together!.theirs()?.s; if (!s) return; const c = Math.cos(s.pitch), d = { x: -Math.sin(s.yaw) * c, y: Math.sin(s.pitch), z: -Math.cos(s.yaw) * c }, at = { x: s.x + d.x * 0.6, y: s.y + 1.45 - 0.45 * s.crouched - 0.4 * s.prone, z: s.z + d.z * 0.6 }, hit = cast(at, d, 60, world), L = hit?.distance ?? 60;
    effects.shot(new Vector3(at.x, at.y, at.z), [{ hit, end: { x: at.x + d.x * L, y: at.y + d.y * L, z: at.z + d.z * L } }], null, new Vector3(Math.cos(s.yaw), 0, -Math.sin(s.yaw)));
  };
  /** Doors, boards and searched places are the same for both. */
  let toldAt = 0; const telling = (what: 'all' | 'changes') => { const t = together!, at = t.now(); t.ways(shares!.ways[what](at)); t.left(shares!.looked[what](at).map(([key, has]) => ({ key, has }))); t.took(takes![what](at)); const news = stands![what](at); if (t.room.first) { t.set(news); return; } const { set, moves } = sharing!.out(news); t.set(set); t.moves(moves); };
  /** The other player on a chair, a bed or in a parked car, and the animal in their arms. `floor`: where they stood. */
  /** What you do at a prep table right now, for the other one to see. */ let atWork_: Work | null = null;
  const stool = new Group(), onStool = new Vector3(); let inCar: { x: number; z: number; car: boolean } | null = null, theirs_game: { of: string; o: Object3D; legs: Vector3 | null } | null = null;
  const satDown = (s: Seat, floor: number, dt: number) => {
    if (inCar?.x !== s.x || inCar.z !== s.z) inCar = { x: s.x, z: s.z, car: CLUTTER.items.some((it) => isCar(it.kind) && Math.hypot(it.x - s.x, it.z - s.z) < 1.6) };
    const y = Math.min(floor, s.y - 0.3); stool.position.set(s.x, y, s.z); stool.rotation.y = s.yaw + Math.PI; onStool.set(0, s.y - y + 0.12, -0.08); twin.sit(stool, onStool, dt, null, inCar.car ? undefined : { floor: -onStool.y, reach: 0.42 });
  };
  /** An animal as somebody carries it: a deer or a boar hangs over a shoulder. */
  const hung = (g: Game): { o: Object3D; legs: Vector3 | null; rump: Vector3 | null } => { const { kind } = g; if (kind !== 'deer' && kind !== 'boar') return { o: animals.carcass(g), legs: null, rump: null }; const { object, ...at } = animals.slung({ ...g, kind }); return { o: object, ...at }; };
  const theirGame = (g: Game | null) => {
    const of = g ? `${g.kind}${g.size}${g.buck}` : ''; if ((theirs_game?.of ?? '') !== of) { if (theirs_game) scene.remove(theirs_game.o); theirs_game = g && { of, ...hung(g) }; if (theirs_game) scene.add(theirs_game.o); }
    if (theirs_game?.legs) twin.shoulders(theirs_game.o, theirs_game.legs); else if (theirs_game) twin.bears(theirs_game.o, g?.kind !== 'rabbit');
  };
  /** How the town is, as the other one tells it. It waits until you are in the game and your clock is right: on the title it stands at evening, and everything that burns or grows would run on. */
  const waiting: Heard[] = []; let hush = Infinity; const settledIn = () => together!.now() > hush;
  const townNews = () => {
    const t = together!;
    for (const h of waiting.splice(0)) {
      if (typeof h !== 'object') continue; const at = t.now(), lead = t.room.first; if ('dead' in h) horde.hear(h.dead);
      else if ('ways' in h) for (const k of shares!.ways.hear(h.ways, at, lead)) handled(k); else if ('left' in h) for (const { key } of shares!.looked.hear(h.left.map((k) => [k.key, k.has] as const), at, lead)) unlid(byName.get(key)!);
      else if ('took' in h) takes!.hear(h.took, at, lead);
      else if ('set' in h) { if (!lead) { telling('changes'); sharing!.heard(h.set); } stands!.hear(h.set, at, lead); standsToo(); }
      else if ('moves' in h) { // the guest was at your boxes: whoever came first has it
        if (!lead) continue; const short: Stack[] = [], over: Stack[] = []; for (const [key, less, more] of h.moves) { const did = movedIn(storeAt(key), thingsOf([...less]), thingsOf([...more])); short.push(...did.short); over.push(...did.over); }
        t.back(short, over); ringed_ = 0; if (opened && !playing()) stash_.show();
      } else if ('short' in h) { const all = h.short.map((s) => ({ ...s })); takenOut(pack.stacks, all); if (all.length) say2(`${NAME} was faster: ${all.map(told).join(', ')}`); if (h.over.length) { take(h.over); say2('No room left in there. You have it back'); } arms.keep(); if (opened && !playing()) stash_.show(); }
    }
  };
  /** How low they are, for looking at them; and how they lay when they were helped up: they fell another way in their own game than here. */
  const apart_ = { crouched: 0, prone: 0 }; let lay_: number | null = null;
  const upright = (s: PlayerState): PlayerState => {
    if (s.whole?.move !== 'get_up') { lay_ = null; return s; } if (twin.doll) lay_ = twin.lies; if (lay_ === null) return s;
    const k = Math.min(1, Math.max(0, (s.whole.at - 3) / 2.4)), off = Math.atan2(Math.sin(s.yaw - lay_), Math.cos(s.yaw - lay_)); return { ...s, yaw: lay_ + off * k * k * (3 - 2 * k) };
  };
  /** Word of how the other one is, when that changes for the worse or the better. `left`: how long they still lie there (s). */
  let mateWas: MateIs | null = null, lies_ = 0;
  const watchMate = (dt: number) => {
    const m = mateIs(), was = mateWas; mateWas = m; if (!m || !was) return; lies_ = Math.max(0, lies_ - dt); if (down) return;
    if (m.down && !was.down) { lies_ = LIES; sign(`${NAME} is down`); say2(`${NAME} is down. Get to them and help them up`); }
    else if (was.down && !m.down && together!.theirs()!.s.whole?.move !== 'get_up') say2(`${NAME} is awake again, at their bed`);
    else if (m.bad && !was.bad && !was.down) say2(`${NAME} has a bad wound. See to it with a bandage, medicine or cloth`);
  };
  const meeting = (dt: number, now: PlayerState) => {
    const t = together!, on_ = menu.started, hours = on_ && real === null ? land.clock.hours : null;
    if (t.far && on_) { bot ??= new Bot(t.far, (w) => groundFor(w), { path: (a, b) => route.path(a, b, 6000), places: [...LAND.viewpoints.map((v) => v.pos), ...insides.map((s) => { const { hole } = s.doors[0]; return s.at((hole.from + hole.to) / 2, -1.6); })], you: () => player, dark: () => isNight(land.clock.hour) }, { x: player.x + Math.cos(player.yaw) * 1.8, z: player.z - Math.sin(player.yaw) * 1.8, yaw: player.yaw }, Date.now()); bot.update(dt, t.now()); }
    for (const h of t.update(on_ ? now : null, hours, aboard(), (!playing() && !live.on) || tools.unseen, { health, bad: wound.open }, { ...(sat ? { sit: sat } : {}), ...(carry ? { game: carry } : {}), ...(atWork_ && using.now ? { prep: atWork_ } : {}), ...(abed_ ? { bed: true as const } : {}) })) {
      if (lasting(h)) { waiting.push(h); continue; } if (typeof h === 'object' && 'dead' in h) { horde.hear(h.dead); if (h.dead.t === 'hit' && h.dead.b && h.dead.n) effects.body({ x: h.dead.b[0], y: h.dead.b[1], z: h.dead.b[2] }); continue; }
      if (typeof h === 'object' && 'beast' in h) { const { i, n, by, took, where } = h.beast, a = herds.animals[i]; if (a) { if (took) herds.take(a); else { if (where !== 'finish') effects.body({ x: a.x, y: a.y + NATURE[a.kind].high, z: a.z }); herds.strike(a, n, { x: by[0], z: by[1] }, where); } } continue; }
      if (typeof h === 'object' && 'aid' in h) { aidedBy(h.aid); continue; }
      if (h === 'came' && t.room.first) { t.anew(); word_.anew(); for (const k of horde.lying()) t.tell(k); telling('all'); }
      if (h === 'swap') become(t.room.who); if (typeof h === 'object' && 'shot' in h) { theirNoise = theirBang = isGun(h.shot) ? gunWith(h.shot).heard : 0; const far = Math.hypot(apart.x - player.x, apart.z - player.z); if (far < 260) sounds.far(isGun(h.shot) ? h.shot : 'pistol', 0.9 * (1 - far / 260) ** 2); if (far < 120 && twin.object.visible) theirShot(); }
      if (h === 'left' && on_ && greeted) sign(`${NAME} has left`); if (h === 'left' || h === 'closed') greeted = false; if (h === 'closed' && on_) { sign(`${NAME} has left`); say2('It was their game. You are on your way back to the title'); setTimeout(() => part(), 5000); } if (h === 'older') say2('One of you has an older version of the game. Reload both pages'); if (h === 'full' && on_) sign('Two are playing here already');
      if (!on_ && typeof h !== 'object') say.textContent = roomLine();
    }
    if (t.why !== line_) { if (!on_) say.textContent = roomLine(); else say2(t.why || 'Connected again'); line_ = t.why; }
    const p = t.theirs(), k = p && p.more.ride, inside = k && k.seat !== 'bed' ? truckViews[k.car]?.view : undefined;
    if (p) { Object.assign(apart, { x: p.s.x, y: p.s.y, z: p.s.z }); if (inside) twin.sit(inside.object, k!.seat === 'wheel' ? HIPS : BESIDE_.hips, dt, k!.seat === 'wheel' ? { at: inside.steering, turned: towed?.drive.steer ?? 0 } : null); else if (p.more.sit) satDown(p.more.sit, p.s.y, dt); else twin.update(upright(p.s), dt); theirGame(on_ && !inside ? p.more.game ?? null : null); apart_.crouched = p.s.crouched; apart_.prone = p.s.prone; } else if (theirs_game) theirGame(null); twin.object.visible = !!p && on_;
    if (on_ && p && !greeted && !t.room.first && !ride && !inside && Math.hypot(p.s.x - player.x, p.s.z - player.z) < 1.2) beside(p.s); // both came in at the same moment
    const at = twin.object.visible && !inside && !ride && !fly && !down && !p!.s.down && Math.abs(p!.s.y - player.y) < 1.4 ? giveWay(player, p!.s, player.yaw + (t.room.first ? 1.57 : -1.57), dt) : null, free = at && (push(at.x, at.z, BODY, player.y) ?? at); if (free) { player.x = free.x; player.z = free.z; }
    if (on_ && p && !greeted) { greeted = true; sounds.click(); sign(`${NAME} is here`); setTimeout(() => { if (greeted) say2('This world is the same for both of you. Nothing is saved'); }, 3600); }
    if (on_) watchMate(dt); const to = hours === null ? null : t.room.clock(hours); if (to !== null) { land.clock.hours = to; land.setHour(land.clock.hour); if (Math.abs(to - hours!) > 0.5 && !dozing) caughtUp(); }
    if (on_ && hush === Infinity) hush = t.now() + 3; if (on_ && waiting.length) townNews(); // what was there before you came makes no sound
    if (on_ && t.room.peer && t.now() > toldAt) { toldAt = t.now() + 0.2; telling('changes'); }
  };
  const double = () => { if (together) return; if (seen) { seen = null; twin.object.visible = false; return; } seen = { x: player.x - Math.sin(player.yaw) * 1.6, z: player.z - Math.cos(player.yaw) * 1.6, back: new Playback(), sent: -1, now: 0 }; };
  const hint = $('hint'), say2 = (text: string) => { putHint(hint, text); told_ = Math.max(2.6, text.length * 0.05); };
  /** What your companion says has its own line, so it never covers what G does. */
  const talk = $('talk'); let talks_ = 0;
  const speak = (text: string, by = NAME) => { inside_.heard(); const who = document.createElement('b'); who.textContent = `${by}: `; talk.replaceChildren(who, text); talk.classList.add('on'); talks_ = Math.max(3, text.length * 0.06); };
  let remedy: ItemId | null = null, at_ = 0, /** How that was made. */ made_: string | undefined;
  hudPage($('hud'));
  { const light = await loadLight(); gun.stock(things, light); Figure.carried = { light, food: new Map([...things.keys()].flatMap((id) => { const a = anchorOf(id); return a ? [[id, propOf(single(id, things)!, a)] as const] : []; })) }; Figure.carried.food.set('phone', phoneProp(phoneModel())); }
  const minimap = createMinimap($('hud').querySelector('canvas')!, land, town.object); town.handed(); const thumbs = createThumbs(renderer, gun.guns, things, (id, mix) => { if (mix) return bowlWith(id, mix); if (!isWhole(id) || id === 'whole_cans') return null; const g = new Group(), one = wholeModel(id).object; one.rotation.set(0.4, -0.58, 0); return g.add(one); }), pictures = Promise.all([minimap.ready, thumbs.ready, built.pictures()]); pictures.catch(() => {}); /* waited for at the very end */ built.dress(thumbs.css); const hud = createHud($('hud'), minimap, thumbs), keyFor = (a: Action) => {
    if (!hands.pad) return nameOf(settings.binds[a].find(Boolean) ?? '');
    const code = (binds()[a] ?? settings.pad.foot[a])?.find(Boolean); return code ? padName(code, hands.sony) : '';
  };
  bar.at('animals'); const needs = new Needs(), day = () => land.clock.day + 1, herds = new Herds({ ...valley, wallPush: (x, z, r) => push(x, z, r) }, land.clock.hour, 1, HERE === 'rockport' ? ROCKPORT_HERDS : HERDS), animals = await createAnimals(herds.animals, valley.heightAt, tier); things.set('antlers', animals.antlers);
  /** The blood of a hurt deer. */
  const trail = new Trail(), trailDrawn = createTrailView(trail, valley.heightAt); scene.add(trailDrawn.object);
  scene.add(animals.object);
  if (saved) { needs.food = saved.food; needs.water = saved.water; needs.tired = saved.tired ?? 0; needs.energy = saved.energy; needs.sick = saved.sick; needs.rested = saved.rested; needs.fit = saved.fit; Object.assign(needs, saved.goods); saved.beds.forEach((b, i) => { if (beds[i]) Object.assign(beds[i], b); }); }
  bar.at('trucks'); const wornNow = await worn, bundle = createBundles(), truckViews = trucks.map((t) => { const bed = createBedView({ worn: wornNow, pile: garden.pile, bedroll: () => camps.copy('bedroll'), carcass: animals.carcass, limp: animals.limp }), view = createCarView(bed, { bundle, carcass: animals.carcass, racked: animals.racked }); view.place(t.car, t.seat); view.rig(t.car); bed.show(t.car.bed); scene.add(view.object); return { bed, view }; }), lying_ = new Map<Laid, Object3D>();
  /** The animal over your shoulder, and what you see of it. */
  const ACROSS = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2 - 0.12);
  /** One over your shoulder: its rump and hind legs are at the right edge of the view, low enough to see where you go. Where the rump is before your eyes (m), and how far it is turned. */
  const OVER = { deer: { at: [0.75, -0.56, -0.92], turn: 0.8 }, boar: { at: [0.6, -0.42, -0.76], turn: 0.3 } } as const, own = { turn: new Quaternion(), at: new Vector3() };
  let carry: Game | null = null, carried: Object3D | null = null;
  /** A deer or a boar over your shoulder, or nothing. A rabbit hangs on your pack instead, as long as there is room, and your hands stay free. */
  const shoulder = (g: Game | null) => { if (g?.kind === 'rabbit' && pack.room('hare')) { take([{ id: 'hare', n: 1 }]); sounds.scuff(); g = null; } if (carried) scene.remove(carried); carry = g; own.turn.copy(ACROSS); own.at.set(0.2, -0.5, -0.6); carried = null; if (g) { const { o, rump } = hung(g); carried = o; if (rump && (g.kind === 'deer' || g.kind === 'boar')) { const { at, turn } = OVER[g.kind]; own.turn.setFromAxisAngle(new Vector3(0, 1, 0), Math.PI + turn); own.at.fromArray(at).sub(rump.applyQuaternion(own.turn)); } } if (carried) { carried.traverse((o) => { o.frustumCulled = false; o.castShadow = false; }); scene.add(carried); sounds.scuff(); } };
  const showLaid = () => {
    for (const [l, o] of lying_) if (!laid.includes(l)) { scene.remove(o); lying_.delete(l); }
    for (const l of laid) if (!lying_.has(l)) { const { kind } = l, o = kind === 'deer' || kind === 'boar' ? animals.drop({ ...l, kind }, l, (x, z) => Math.max(floorAt(x, z, l.y + 0.4), tops.topAt(x, z, l.y + 0.1))) : animals.carcass(l); if (kind === 'rabbit' || kind === 'bear') { o.position.set(l.x, l.y, l.z); o.rotation.y = l.yaw; } scene.add(o); lying_.set(l, o); }
  };
  const setDown = () => {
    if (!carry) return;
    const x = player.x - Math.sin(player.yaw) * 1.1, z = player.z - Math.cos(player.yaw) * 1.1, at = push(x, z, 0.3, player.y) || Math.abs(floorAt(x, z, player.y + 0.5) - player.y) > 1 ? player : { x, z };
    laid.push({ ...carry, x: at.x, y: Math.max(floorAt(at.x, at.z, player.y + 0.5), tops.topAt(at.x, at.z, player.y + 0.1), truckTops.topAt(at.x, at.z, player.y + 0.1)), z: at.z, yaw: player.yaw + Math.PI / 2 }); shoulder(null); showLaid(); sounds.scuff();
  };
  showLaid();
  const free = () => !fitting && !down && !fly && player.climbing === null && player.grounded && arms.reloading === null && arms.bashing === null;
  /** Places looked through already, and what did not fit in the pack. */
  const looked = new Map<string, Stack[]>(Object.entries(saved?.looked ?? {})), names = new Map(rooms.flatMap((s) => s.blocks.map((b) => { const p = s.at(b.x0, b.d0); return [b, `${b.spot}:${p.x.toFixed(1)},${p.z.toFixed(1)}`] as const; }))), pockets = Object.assign(new Pockets(), { plenty: hard().finds }), carBy = carSpots(CLUTTER.items);
  /** What your phone's map can have on it here, and what you have found so far, the newest last. */
  const pois = poisOf(HERE, {
    shops: insides.filter((s) => s.plan !== 'house').map((s) => { const { hole } = s.doors[0]; return { ...s.at((hole.from + hole.to) / 2, -1.6), name: SHOP_WORDS[s.plan] }; }), camps: CAMPS,
    open: LAND.viewpoints.map((v) => ({ x: v.pos.x, z: v.pos.z, name: v.name })), roads: GATES[HERE].map((g) => ({ x: g.x, z: g.z, name: TOWNS[g.to].name })),
  }), found_ = new Set(saved ? saved.found ?? older(pois, Object.keys(saved.looked)) : []), news = new News(); let finds_ = 0;
  /** What you have uncovered of a town you do not know, for the big map and your phone. `uncovered`: goes up with every bit more. */
  const seen_ = Object.fromEntries(Object.entries(saved?.seen ?? {}).map(([k, v]) => [k, unpacked(v, placeOf(k))])) as Partial<Record<PlaceId, Uncovered>>; let uncovered = 1;
  if (!KNOWN.has(HERE)) { seen_[HERE] ??= saved ? fromBefore(HERE, Object.keys(saved.looked), [saved.home, ...pois.filter((p) => found_.has(p.id))]) : newSeen(HERE); }
  const travelled = HERE !== 'concrete' || Object.keys(saved?.away ?? {}).length > 0;
  /** Named by where it is, so a save still fits when more places are added. */
  /** What the shop it stands in sold, and what it is called. */
  const shopOf = new Map(rooms.flatMap((s) => s.blocks.filter((b) => b.spot).map((b) => [b, s.plan] as const))), goodsAt = (p: Block | CarSpot | CampChest) => ('what' in p && shopOf.has(p) ? goodsIn(shopOf.get(p)!, p) : undefined), nameOf_ = (p: Block | CarSpot | CampChest) => ('what' in p && shelfName(p)) || SPOTS[p.spot!].name;
  const called = (p: Block | CarSpot | CampChest) => { const at = 'car' in p ? p.car : 'camp' in p ? p.camp : null; return at ? `${p.spot}:${at.x.toFixed(1)},${at.z.toFixed(1)}` : names.get(p as Block)!; };
  const ahead_ = () => ({ x: -Math.sin(player.yaw) * Math.cos(player.pitch), y: Math.sin(player.pitch), z: -Math.cos(player.yaw) * Math.cos(player.pitch) }), eye_ = () => (sat ? { x: sat.x, y: sat.y + SAT_EYE, z: sat.z } : { x: player.x, y: player.eyeY, z: player.z });
  /** The bent locker of the fire engine, until somebody pries it open. */
  const stuck = (p: Hidden['place']) => p.spot === 'locker' && !picked.has(PRIED);
  /** What you sit on. Your feet stay where you stood, and there you get up. */
  let sat: Seat | null = null, /** Bent over, being sick: how long still (s). */ bent_ = 0;
  const boxMine = (b: Box): Mine => ('id' in b ? { is: 'thing', p: b as unknown as Placed } : { is: 'box', p: b });
  const boxHere = (): Box | null => { const eye = eye_(), d = ahead_(), mine = storeBy(placed_, player, eye, d, (t) => (cast(eye, d, t, world)?.distance ?? Infinity) > t - 0.14); return (mine as Box | null) ?? boxBy(boxes, player); }, spot = () => { if (boxHere()) return null; const s = spotBy(rooms, player, undefined, (b) => !!b.spot && !stuck(b))?.block ?? carBy(player) ?? chestBy(player); return s && !emptied(s) ? s : null; };
  /** Houses of yours, and the one you are in or null. */
  const homes = homesOf(saved?.homes), mine_ = () => { const s = within({ x: player.x, y: player.y + 0.5, z: player.z }); return s && homes.has(homeKey(s)) ? s : null; };
  type Hidden = { place: Block | CarSpot | CampChest; at: Pt; stands: Pt[] };
  /** There is nothing to take there, and you can tell: it was looked through, or it is an open shelf with nothing on it. */
  const emptied = (p: Hidden['place']): boolean => settled_(p)?.length === 0;
  /** The chests that are sure to have a hatchet. */
  const axes = chestPlaces().filter((c) => c.place.sure?.some((s) => s.id === 'hatchet'));
  const caches: Hidden[] = [...roomPlaces(rooms), ...carPlaces(CLUTTER.items), ...chestPlaces()], unsearched = () => caches.filter((h) => !emptied(h.place) && !stuck(h.place));
  /** The first hammer is always in the house nearest to where you start. */
  const start_ = STOPS[START].pos, near_ = insides.filter((s) => s.plan === 'house').sort((a, b) => Math.hypot(a.front.a.x - start_.x, a.front.a.z - start_.z) - Math.hypot(b.front.a.x - start_.x, b.front.a.z - start_.z))[0], toolbox = HERE !== 'concrete' ? undefined : near_?.blocks.find((b) => b.spot === 'cupboard');
  /** And the first wrench is in the workshop, with a screwdriver. */
  const wrenches = insides.find((s) => s.plan === 'workshop')?.blocks.find((b) => b.spot === 'tools' && !b.gone);
  /** A crowbar lies with the tools in another place. */
  const prys = insides.filter((s) => !wrenches || !s.blocks.includes(wrenches)).flatMap((s) => s.blocks).find((b) => b.spot === 'tools' && !b.gone);
  for (const { place: p } of carPlaces(CLUTTER.items)) if (p.vehicle.line?.bare && !looked.has(called(p))) looked.set(called(p), []); // most of the line was searched long ago
  if (wrenches && saved && looked.get(called(wrenches))?.length === 0 && !pack.count('wrench') && !Object.keys(saved.picked).some((k) => k.startsWith('strip:'))) looked.set(called(wrenches), [{ id: 'wrench', n: 1 }, { id: 'screwdriver', n: 1 }]); // a save from before they were there
  if (toolbox && saved && !Object.keys(saved.ways).length && !pack.count('hammer')) looked.delete(called(toolbox)); // a save from before there was any use for one
  /** The pump shotgun is in the sporting goods store, in the case under the counter, with a few shells. */
  const gunCase = insides.find((s) => s.plan === 'sports')?.blocks.find((b) => b.spot === 'till' && !b.gone), SHELVED: Stack[] = [{ id: 'pump', n: 1 }, { id: 'shells', n: 6 }];
  if (gunCase && saved && !saved.pump && looked.has(called(gunCase))) looked.set(called(gunCase), [...looked.get(called(gunCase))!, ...SHELVED]); // a save from before there was one
  /** The hunting rifle was left in an abandoned camp: the chest nearest to town after the one with the hatchet, with some rounds. */
  const lodge = HERE === 'concrete' ? chestPlaces().slice(1).sort((a, b) => Math.hypot(a.at.x, a.at.z) - Math.hypot(b.at.x, b.at.z))[0]?.place : undefined, LEFT: Stack[] = [{ id: 'rifle', n: 1 }, { id: 'riflerounds', n: 9 }];
  if (lodge && saved && !saved.rifle && looked.has(called(lodge))) looked.set(called(lodge), [...looked.get(called(lodge))!, ...LEFT]); // the same
  /** The sawed-off lies under the bar in the tavern, and before that a few shells in a drawer. */
  const underBar = saved?.picked[HAD] ? undefined : barOf(insides), withShells = HERE === 'concrete' && underBar ? drawerOf(roomPlaces(insides), LAND.viewpoints[0].pos) : undefined;
  /** What is in one of them: what was left there, or decided now. */
  /** Hungry, with nothing to eat on you: 1, else 0. */
  const noFood = () => (needs.food < 60 && !pack.stacks.some((s) => item(s.id).feeds) ? 1 : 0);
  const settled_ = (p: Hidden['place']): Stack[] | undefined => looked.get(called(p)) ?? (p === toolbox ? [{ id: 'hammer', n: 1 }, { id: 'nails', n: 12 }] : p === prys ? [{ id: 'crowbar', n: 1 }] : p === wrenches ? [{ id: 'wrench', n: 1 }, { id: 'screwdriver', n: 1 }] : p === gunCase ? SHELVED.map((k) => ({ ...k })) : p === lodge ? LEFT.map((k) => ({ ...k })) : p === underBar ? BAR.map((k) => ({ ...k })) : undefined) ?? ('sure' in p ? p.sure : undefined) ?? (shelves_.has(called(p)) ? [...(p === withShells ? DRAWER : []), ...shelves_.get(called(p))!].map((k) => ({ ...k })) : undefined);
  const inIt = (p: Hidden['place']): Stack[] => settled_(p) ?? [...(p === withShells ? DRAWER.map((k) => ({ ...k })) : []), ...pockets.in(p.spot!, pack.short(arms.loaded(4)), noFood(), goodsAt(p))];
  /** What is on every shelf you can see the goods of. It hangs on the place and on the number of this playthrough, so it never changes while you look and it is the same for both of you: in a room that number comes from what you both opened it with. */
  const stocked = saved?.stocked ?? Math.floor(Math.random() * 4294967296), shelves_ = new Map<string, Stack[]>(), stockUp = () => {
    shelves_.clear(); for (const s of rooms) for (const [k, all] of onShelves(s.blocks.filter((b) => b.spot && showsAll(s, b)).map((b) => ({ key: names.get(b)!, spot: b.spot!, goods: goodsIn(s.plan, b) })), hard().finds, `${ROOM ? numberOf(ROOM.code) : stocked}|${HERE}`)) shelves_.set(k, all);
    roomsDrawn.sells((b) => !b.spot || emptied(b)); // what nobody can look through has nothing for you either
  };
  for (const [id, o] of [...things, ...HELD_IDS.filter((id): id is HeldId & ItemId => id in ITEMS).map((id) => [id, gun.lying[id] ?? gun.guns[id]] as const)]) camps.things.set(id, o); bagsDrawn.show([]); bagsDrawn.show(bags); // now there are models of what lies about
  /** The lid goes up, and stays up: what is in there is settled from then on. */
  const unlid = (p: Hidden['place'] | null) => { if (p && 'what' in p) roomsDrawn.stock(p); if (p && 'what' in p && p.what === 'fridge') { if (!looked.has(called(p))) looked.set(called(p), inIt(p)); for (const { id } of looked.get(called(p))!) if (keepsCold(id)) furniture.move(p, LARDER[roomFor(id)].move, 1); } if (p && 'what' in p && (p.what === 'counter' || p.what === 'fridge') && !furniture.opened(p, 'doors')) { furniture.move(p, 'doors', 1); if (Math.hypot(player.x - names_(p).x, player.z - names_(p).z) < 25) sounds.latch(true); } if (!p || !('camp' in p)) return; const fresh = !looked.has(called(p)); if (fresh) looked.set(called(p), inIt(p)); camps.chest(p.camp, looked.get(called(p))!); if (fresh && Math.hypot(player.x - p.camp.x, player.z - p.camp.z) < 25) sounds.lid(); };
  stockUp();
  const names_ = (b: Block) => { const h = caches.find((c) => c.place === b); return h ? h.at : { x: Infinity, z: 0 }; };
  for (const { place: p } of caches) if ('what' in p && (p.what === 'counter' || p.what === 'fridge') && looked.has(called(p))) furniture.move(p, 'doors', 1, true);
  /** What a fridge shows inside: what was left there, or the food you keep in that house. */
  const roomOf_ = new Map(rooms.flatMap((s) => s.blocks.filter((b) => b.what === 'fridge' && modelFor(b)).map((b) => [b, s] as const)));
  const larder = createLarder([...roomOf_.keys()], furniture, camps.things, (b) => homes.get(homeKey(roomOf_.get(b)!))?.stacks ?? looked.get(called(b)) ?? []); scene.add(larder.object);
  for (const { place: p } of caches) if ('camp' in p && looked.has(called(p))) camps.chest(p.camp, looked.get(called(p))!, true);
  const byName = new Map(caches.map((h) => [called(h.place), h.place] as const)), shares = together ? { ways: new Shared(ways), looked: new Same<Stack[]>(() => looked, (k) => looked.get(k), (k, v) => (byName.has(k) ? void looked.set(k, v) : false), equal) } : null;
  /** Your companion goes through it. What they took. */
  const theyTake = (all: Stack[]) => { const left: Stack[] = [], got: Stack[] = []; for (const { id, n } of all) { const k = n - packs(friend.mind.pack, id, n); if (k) left.push({ id, n: k }); if (n > k) got.push({ id, n: n - k }); } return { left, got }; };
  /** Opens or shuts a door. False if somebody is standing in it. */
  const swingDoor = (o: Door, open: boolean): boolean => {
    if (o.open === open) return true;
    if (o.broken || ways.some((w) => w.door === o && w.boards)) return false;
    if (!open && [player, ...(friend.trek ? [] : [friend.walker]), ...(together && twin.object.visible ? [apart] : []), ...horde.all.filter((k) => k.here && k.mind.state !== 'dead').map((k) => k.walker)].some((w) => inDoorway(o, w))) return false;
    o.open = open; redoor(); const p = before(o, player); route.forget(p.x, p.z, 3);
    if (Math.hypot(player.x - p.x, player.z - p.z) < 25) sounds.latch(open);
    return true;
  };
  /** A door or window changed: what is solid, what is drawn and which ways are open. */
  const changed = (w: Way) => { redoor(); waysDrawn.show(w); if (w.door) doorsDrawn.wear(w.door, w.door.open ? 0 : w.hurt / DOOR); const p = standAt(w, true); route.forget(p.x, p.z, 3); };
  const near = (w: Way, far = 45) => { const p = standAt(w, true); return Math.max(0, 1 - Math.hypot(p.x - player.x, p.z - player.z) / far) ** 2; };
  /** It gives way under their blows. */
  const gaveWay = (w: Way, gave: 'door' | 'glass' | 'board', loud: number) => { if (gave === 'glass') sounds.glass(0.8 * loud); else sounds.crack(loud); changed(w); if (within({ x: player.x, y: player.y + 0.5, z: player.z }) === w.s) { shake(0.5, 0.3, 160); say2(gave === 'glass' ? 'A window broke' : gave === 'door' ? 'They broke a door down' : 'A board came off'); } };
  /** Something was done to it in the other one's game: by them, or by one of the dead. */
  const handled = ({ way: w, was }: { way: Way; was: WayNow }) => {
    if (!settledIn()) return changed(w); const loud = near(w), broke = !!w.door?.broken && !was.broken; // before you are in: only how it is now
    if (broke || (was.glass && !w.glass) || (w.boards < was.boards && was.hurt > 0)) { if (was.glass && !w.glass) theirNoise = HAMMER; return gaveWay(w, broke ? 'door' : was.glass && !w.glass ? 'glass' : 'board', loud); }
    if (w.boards === was.boards && w.hurt > was.hurt) { wear(w, true); if (!w.door || w.door.open) waysDrawn.jolt(w); return sounds.pound(0.9 * loud); }
    if (w.boards !== was.boards || (was.broken && !w.door?.broken) || w.hurt < was.hurt || (was.old ?? 0) > w.old + 1) { theirNoise = HAMMER; if (loud > 0.05) { if (w.boards < was.boards) sounds.crack(0.5 * loud); else sounds.nail(loud); } }
    else if (w.door && was.open !== w.door.open && loud > 0.2) sounds.latch(w.door.open);
    changed(w);
  };
  /** One of the dead hits it. */
  /** How beaten up a door is, 0 to 1. */
  const wear = (w: Way, hit = false) => { if (w.door) doorsDrawn.wear(w.door, w.door.open ? 0 : w.hurt / DOOR, hit); }; for (const w of ways) wear(w);
  const banged = (w: Way, at?: Vec) => { const wasGlass = w.glass, gave = bang(w, BLOW * hard().break), loud = near(w), door = w.door && !w.door.open; wear(w, true); if (!door) waysDrawn.jolt(w); if (at && loud > 0.15) { const a = standAt(w, true), b = standAt(w, false), out = Math.hypot(at.x - a.x, at.z - a.z) < Math.hypot(at.x - b.x, at.z - b.z), L = Math.hypot(b.x - a.x, b.z - a.z), s = (out ? 1 : -1) / L; effects.knock(at, { x: (b.x - a.x) * s, y: 0, z: (b.z - a.z) * s }, wasGlass ? 'glass' : 'wood', gave ? 1 : 0.35); } if (!gave) return sounds.pound(0.9 * loud); gaveWay(w, gave, loud); };
  /** The building or the room of a base somebody is in, if any. */
  const shelter = (p: Vec) => within(p) ?? built!.siege.roomAt(p);
  /** One of them hits something made of the kit, and it may come down with all it held up. */
  const beaten = (p: Built, at: Vec) => {
    const mine = built!.siege.roomAt({ x: player.x, y: player.y + 0.5, z: player.z }), ours = !!mine && Math.hypot(p.x - player.x, p.z - player.z) < 14, glass = p.kind === 'window' && !p.gone, { gave, down } = built!.hit(p, BLOW * hard().break), loud = Math.max(0, 1 - Math.hypot(p.x - player.x, p.z - player.z) / 45) ** 2;
    const c = spotOn(p, 0, -0.11), x = c.x - at.x, z = c.z - at.z, side = x * Math.sin(p.yaw) + z * Math.cos(p.yaw) > 0 ? 1 : -1, way = { x: Math.sin(p.yaw) * side, y: 0, z: Math.cos(p.yaw) * side };
    if (loud > 0.15) { effects.knock(at, way, glass ? 'glass' : 'wood', gave ? 1 : 0.35); for (const q of down.slice(0, 10)) for (const u of [-0.8, 0.8]) { const m = spotOn(q, u, 0); effects.knock({ x: m.x, y: q.y + (isWall_(q.kind) ? 1.2 : 0.2), z: m.z }, way, 'wood', 1); } }
    if (!gave) return sounds.pound(0.9 * loud);
    if (gave === 'glass') sounds.glass(0.8 * loud); else { sounds.crack(loud); if (down.length > 1) setTimeout(() => sounds.crack(loud), 140); }
    if (ours) { shake(gave === 'wall' ? 0.8 : 0.5, 0.4, gave === 'wall' ? 260 : 160); say2(gave === 'glass' ? 'A window broke' : gave === 'door' ? 'They broke a door down' : down.length > 1 ? 'They brought part of it down' : 'They broke a wall down'); }
  };
  /** You break a window. */
  const smash = (w: Way) => { w.glass = false; sounds.glass(0.8); hammered = performance.now() + 400; waysDrawn.show(w); };
  /** The glass in front of the axe in the fire hall: as loud as any other. Nobody makes a joke right there. */
  let mourning = 0; const smashCase = () => { picked.set(BROKEN, 1e9); mourning = performance.now() + 30000; memorial.show(caseNow(picked)); sounds.glass(0.8); hammered = performance.now() + 400; effects.knock({ x: camera.position.x + ahead.x * 0.9, y: camera.position.y + ahead.y * 0.9, z: camera.position.z + ahead.z * 0.9 }, { x: ahead.x, y: 0, z: ahead.z }, 'glass', 1); }, caseMet = (d: Vec) => (caseNow(picked) === 'shut' ? glassAt(axeOn, camera.position, d) : Infinity);
  /** The same for one made of the kit. */
  const smashKit = ({ p, t }: { p: Built; t: number }) => { const at = { x: camera.position.x + ahead.x * t, y: camera.position.y + ahead.y * t, z: camera.position.z + ahead.z * t }; built!.hit(p, 0); effects.knock(at, { x: ahead.x, y: 0, z: ahead.z }, 'glass', 1); sounds.glass(0.8); hammered = performance.now() + 400; };
  /** Until when you are heard hammering. */
  let hammered = 0;
  /** With the hammer: what it is for is done at the end. */
  /** Kneeling over it with a knife, point up in the fist, for a moment; then back to what you held. Anything else you do breaks it off. */
  const carveUp = (act: () => void, long: number) => { if (bladeIn(pack) === 'knife' || !pack.blades().some((b) => b !== 'pickaxe')) { bed_ = null; place_ = null; chore_ = { hint: '', act }; using.start('search', 'slice', 'knife', long); sounds.cut(); return ''; } const was = arms.id, mine = pack.blades().filter((b) => b !== 'pickaxe'), knife = mine.find((b) => b === arms.id) ?? mine.find((b) => !isAxe(b)) ?? mine[0]; if (arms.reloading !== null) return 'Not while you reload'; arms.id = isAxe(arms.id) ? mine.find((b) => !isAxe(b)) ?? arms.id : knife; bed_ = null; place_ = null; chore_ = { hint: '', act: () => { arms.id = was; act(); } }; using.start('cut', null, undefined, long); sounds.cut(); return ''; };
  const hammering = (act: () => void) => { bed_ = null; place_ = null; chore_ = { hint: '', act }; using.start('board'); };
  /** With a crowbar, if you have one. */
  const levering = (act: () => void) => { if (!pack.count('crowbar')) return hammering(act); bed_ = null; place_ = null; chore_ = { hint: '', act }; using.start('search', 'wrench', 'crowbar'); };
  /** The body at your feet to search. Not while you look straight at a door, or with a hammer at a window: after a bad night they lie right under them. */
  const corpse = () => {
    const one = horde.fallen(player, 1.7); if (!one || player.pitch < -0.35 || ride || carry) return one;
    camera.getWorldDirection(ahead); const eye = { x: player.x, y: player.eyeY, z: player.z };
    return doorBy(doors, eye, ahead) || ((pack.count('hammer') || pack.count('crowbar')) && wayBy(ways, eye, ahead)) ? null : one;
  };
  /** The door or window you are looking at from near enough. */
  const atWay = (): Offer | null => {
    if (ride || fitting || fly || down || asleep || corpse() || spot()) return null;
    camera.getWorldDirection(ahead); const eye = { x: player.x, y: player.eyeY, z: player.z }, through = carry ? null : throughBy(doors, eye, ahead), o = doorBy(doors, eye, ahead) ?? (through && !chore()?.act ? through : null), w = o ? ways.find((k) => k.door === o)! : wayBy(ways, eye, ahead);
    if (!w) return null;
    const thing = w.door ? 'door' : 'window', inside = within({ x: player.x, y: player.y + 0.5, z: player.z }) === w.s, list: Choice[] = [], hammer = pack.count('hammer') > 0;
    if (o && !w.boards) list.push({ say: `${o.open ? 'shut' : 'open'} the door`, act: () => { if (!swingDoor(o, !o.open)) return 'Something is in the doorway'; if (o.open) ajar_ = o; return ''; } });
    const can = (j: WayJob) => pack.count('plank') >= COST[j].plank && pack.count('nails') >= COST[j].nails, jobs = jobsOf(w), job = jobs.find(can) ?? jobs[0] ?? null, need = job && COST[job], enough = job && can(job), aged = sayBoards(w.boards ? w.old : 0), takes = need ? [need.plank ? `${need.plank} plank${need.plank > 1 ? 's' : ''}` : '', `${need.nails} nail${need.nails > 1 ? 's' : ''}`].filter(Boolean).join(' and ') : '';
    const does = job === 'patch' ? `patch the boards with a plank and ${COST.patch.nails} nails` : job === 'mend' ? 'mend it' : job === 'door' ? 'hang a new door' : `nail a board over the ${thing} (${w.boards + 1} of ${FULL})`;
    if (job && enough && hammer && inside && !carry) list.push({ say: does, act: () => { hammering(() => { if (!jobsOf(w).includes(job) || !pack.spend('nails', need.nails) || !pack.spend('plank', need.plank)) return; work(w, job); changed(w); say2(job === 'patch' ? 'The boards are good again' : job === 'mend' ? 'Mended' : job === 'door' ? 'The door is back up' : w.boards === FULL ? `The ${thing} is shut up tight` : `${w.boards} of ${FULL} boards up`); }); return ''; } });
    if (!w.door && !w.boards && !carry) list.push({ say: `climb ${inside ? 'out' : 'in'} through the window`, act: () => {
      const to = standAt(w, inside), at = push(to.x, to.z, BODY, w.s.floor + 0.05) ?? to; if (Math.hypot(at.x - to.x, at.z - to.z) > 0.9) return 'Something is in the way';
      if (w.glass) smash(w); player.place(at.x, at.z, player.yaw, player.pitch); easing = EASE; needs.spend(LEAP); sounds.scuff(); return '';
    } });
    if (w.boards && (hammer || pack.count('crowbar')) && inside && !carry) list.push({ say: 'pull a board off', act: () => { levering(() => { const got = refund(w); if (!pry(w)) return; const all = take([...(got.plank ? [{ id: 'plank' as const, n: got.plank }] : []), ...(got.nails ? [{ id: 'nails' as const, n: got.nails }] : [])]); changed(w); say2(!all ? `The board is off${FULL_}` : got.plank ? 'You keep the plank and a nail' : got.nails ? 'The board splits. You keep a nail' : 'The board falls apart'); }); return ''; } });
    const lacks = job && inside && !carry && !(enough && hammer) && (hammer || !w.door || w.door.broken) ? (hammer ? `. It takes ${takes} to ${job === 'board' ? 'board it up' : does}` : '. You need a hammer to board it up') : '';
    const patch = job === 'patch', also = aged ? `. ${aged}${patch && inside && !carry && !(enough && hammer) ? `. A plank and ${COST.patch.nails} nails make them good again${hammer ? '' : '. You need a hammer'}` : ''}${patch ? '' : lacks}` : lacks;
    return { key: `way ${w.key} ${w.boards}`, list, also, none: also.slice(2) || (w.boards ? 'Boarded up' : '') };
  };
  /** Everything in town that comes apart (`build/strip.ts`): what stands in the rooms, and what was left in the streets. */
  type Prop = { x: number; z: number; y0: number; y1: number; /** How far it reaches from its middle. */ r: number; points: Pt[]; key: string; s?: Inside; b?: Block; it?: Litter; /** Yours: you put it down yourself (`camp/moving.ts`). */ mine?: Mine };
  const props_: Prop[] = [...blocks.filter(({ s, b }) => stripOf(b, s.plan)).map(({ s, b, points }): Prop => { const p = heartOf(s, b); return { ...p, y0: s.floor + b.y0, y1: s.floor + b.y1, r: Math.hypot(b.x1 - b.x0, b.d1 - b.d0) / 2, points, key: stripKey(p, storeyOf.get(s)), s, b }; }),
    ...CLUTTER.items.filter((it) => stripStreet(it.kind)).map((it): Prop => { const y = valley.heightAt(it.x, it.z); return { x: it.x, z: it.z, y0: y - 0.1, y1: y + it.high, r: Math.hypot(it.long, it.wide) / 2, points: it.points, key: stripKey(it), it }; })];
  const off_ = (it: Litter) => CAR.filter((part) => picked.has(carKey(it, part))), stripNow = (p: Prop): Strip | null => (p.mine ? apartOf(p.mine) : p.b ? stripOf(p.b, p.s!.plan) : stripStreet(p.it!.kind, isCar(p.it!.kind) ? off_(p.it!) : []));
  /** What has to happen before anybody can take it apart. */
  const before_ = ({ s, b, points, y0, y1, mine }: Prop): string | undefined => (mine ? mover.stops(mine) ?? undefined : b?.spot && !emptied(b) ? 'Look through it first' : s && b?.spot && homes.has(homeKey(s)) && !s.blocks.some((q) => q !== b && q.spot && !q.gone) ? 'Your things are in there' : [...placed_, ...boxes].some((q) => q.y > y0 + 0.05 && q.y < y1 + 0.15 && sdPolygon(q, points) < 0.03) ? 'Take your things off it first' : undefined);
  /** The same for what you put down. In the build menu the furniture has keys of its own. */
  const asProp = (mine: Mine): Prop => ({ x: mine.p.x, z: mine.p.z, r: 1, key: '', ...mineShape(mine, player), mine }), mineNear = (): Prop[] => { const cans = mover.string(); return built!.on ? [] : [...mover.all(), ...(cans ? [cans] : [])].map(asProp); };
  /** The one you look at from near enough, or stand right before, with what it takes and what speaks against it. `t`: how far along your line of sight (m). */
  const apartAt = (): { p: Prop; strip: Strip; tool: ItemId | null | undefined; at: Vec; no?: string } | null => {
    if (ride || fitting || fly || down || asleep || carry || line || sat) return null;
    const eye = eye_(), d = ahead_(), near = [...props_.filter((p) => Math.abs(p.x - eye.x) < p.r + 3 && Math.abs(p.z - eye.z) < p.r + 3), ...mineNear()].filter((p) => p.y1 > player.y - 0.5 && p.y0 < player.y + 2.4); let p: Prop | null = null, t = 2.7, at: Vec = eye;
    for (const q of near) { const far = inSight(q.points, q.y0, q.y1, eye, d, t); if (far !== null && far < t && stripNow(q)) { p = q; t = far; } }
    if (p) { if ((cast(eye, d, t, world)?.distance ?? Infinity) < t - 0.15) return null; at = { x: eye.x + d.x * t, y: eye.y + d.y * t, z: eye.z + d.z * t }; } else {
      let least = 0.8; for (const q of near) {
        const e = nearestOn(q.points, player), dx = e.x - player.x, dz = e.z - player.z, far = Math.hypot(dx, dz); if (far >= least || far < 0.02 || Math.abs(q.y0 - player.y) > 1.2 || (-Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / far < 0.7 || !stripNow(q)) continue;
        const y = Math.max(player.y + 0.2, Math.min(eye.y, (q.y0 + q.y1) / 2)); if ((cast({ x: player.x, y, z: player.z }, { x: dx / far, y: 0, z: dz / far }, far, world)?.distance ?? Infinity) < far - 0.12) continue; p = q; least = far; at = { x: e.x, y, z: e.z };
      }
    }
    if (!p) return null; const bare_ = stripNow(p)!, tool = toolFor(bare_.tool, (id) => pack.count(id)), strip = withTool(bare_, tool);
    const no = before_(p) ?? (tool === null ? `You need ${NEEDS[strip.tool]} to ${strip.say}${strip.tool === 'wrench' ? '. Look in workshops, garages and truck beds' : ''}` : undefined);
    return { p, strip, tool, at, no };
  };
  /** What it is and what is in it, for whoever has the tool. */
  const apartHint = (): Chore | null => { const a = built!.on ? null : apartAt(); return a && !a.no ? { hint: `Hold ${keyFor('search')} to ${a.strip.say}: ${inWords(a.strip.gives)}` } : null; };
  /** The same after what else you can do there. */
  const orApart = (text: string): string => { if (!text || text.startsWith('Hold') || built!.on) return text; const a = apartAt(); return a && !a.no ? andAlso(text, `Hold ${keyFor('search')} to ${a.strip.say}`) : text; };
  /** The one you are at, for as long as you hold the key. The dead hear a hammer and a wrench. */
  let prying: { p: Prop; strip: Strip; tool: ItemId | null | undefined; at: Vec; /** The key you hold for it, or null: you said so in the menu. */ by: Action | null; long: number; beat: number } | null = null; const grip = new Hold<Action>(HOLD), BEAT_ = 0.8; let onward = false; // the key is still down from the last one
  /** When the key was tapped with your hands still busy: just before they are free again, it counts. For so long (ms). */
  let tapped_ = 0; const SOON = 500;
  const unmake = (by: Action, quiet = false): void => {
    const a = apartAt(), free_ = built!.free; if (!a || !free() || using.now || (quiet && a.p.mine)) return; if (a.no && !(free_ && a.tool === null)) { if (!quiet) say2(a.no); return; }
    toWork(a, by);
  };
  const toWork = (a: { p: Prop; strip: Strip; tool: ItemId | null | undefined; at: Vec }, by: Action | null) => { const long = built!.free ? 0.4 : a.strip.long; if (!using.start('strip', null, undefined, long)) return; bed_ = null; place_ = null; chore_ = null; prying = { ...a, by, long, beat: 0 }; };
  const isHeld = (id: string): id is HeldId => (HELD_IDS as readonly string[]).includes(id);
  const sortOf = (s: Strip) => (s.rings ? 'metal' : s.tool === 'hammer' ? 'wood' : s.tool === 'wrench' || s.tool === 'screwdriver' ? 'metal' : 'soft'), chips = (at: Vec, sort: 'wood' | 'metal' | 'soft', much: number) => effects.knock(at, { x: -ahead.x * 0.6, y: 0, z: -ahead.z * 0.6 }, sort, much);
  const working = () => {
    if (!prying || !using.now) return; const { p, strip, at, long } = prying, sort = sortOf(strip), e = nearestOn(p.points, player); if ((prying.by && !on(prying.by)) || Math.hypot(e.x - player.x, e.z - player.z) > 3) { using.stop(); prying = null; return; }
    const times = prying.tool && prying.tool !== 'hammer' && isHeld(prying.tool) ? timesOf(prying.tool) : null, n = Math.floor((using.now.k * long) / BEAT_ + (times ? 1 - times.lands / times.seconds : 0.24)); if (n <= prying.beat) return; prying.beat = n;
    const levers = prying.tool === 'crowbar'; if (levers) sounds.crack(0.18); else if (sort === 'wood') sounds.nail(); else if (sort === 'metal') sounds.clank(0.4); else if (strip.tool === 'blade') sounds.cut(); else sounds.scuff();
    if (!levers && (strip.tool === 'hammer' || strip.tool === 'wrench')) hammered = performance.now() + 700; chips(at, sort, sort === 'soft' ? 0.2 : 0.35); if (!steady.matches && sort !== 'soft') feel.kick(0.004, 0);
  };
  /** Gone, and out of everybody's way. */
  const vanish = (p: Prop) => {
    props_.splice(props_.indexOf(p), 1); picked.set(p.key, 1e9); if (p.b) { p.b.gone = true; if (p.b.spot) looked.set(called(p.b), []); roomsDrawn.gone(p.b); furniture.again(); roomLight.moved(p.s!); } else town.gone(p.it!);
    const gone = new Set(p.it ? litter.get(p.it)!.map((c) => c.points) : [p.points]); for (const q of gone) tops.drop(q); world.solids = world.solids.filter((s) => !gone.has(s.points)); route.forget(p.x, p.z, p.r + 1); reboxed();
  };
  /** It, or the next part of a car. True when all of it went. */
  const undo = (p: Prop): boolean => { const part = p.it && isCar(p.it.kind) ? CAR.find((q) => !off_(p.it!).includes(q)) : undefined; if (!part) { vanish(p); return true; } picked.set(carKey(p.it!, part), 1e9); town.gone(p.it!, part); return false; };
  const cameApart = () => {
    const { p, strip, at, by } = prying!, sort = sortOf(strip), { mine } = p, no = mine && (mover.there(mine) ? mover.stops(mine) : 'It is gone'); if (no) { prying = null; return say2(no); } const more = mine ? mover.clear(mine) : '', all_ = mine ? true : undo(p); prying = null; moment(SEATS.includes(strip.name) ? 'seat' : 'apart', { what: strip.name });
    if (sort === 'wood') sounds.crack(0.6); else if (sort === 'metal') { sounds.clank(0.6); sounds.latch(false); } else sounds.scuff();
    chips(at, sort, 1); if (all_) for (let i = 0; i < 4; i++) { const k = Math.random(), a = p.points[i % p.points.length], c = p.points[(i + 2) % p.points.length]; chips({ x: a.x + (c.x - a.x) * k * 0.6, y: p.y0 + (p.y1 - p.y0) * Math.random(), z: a.z + (c.z - a.z) * k * 0.6 }, sort, 0.5); }
    const all = take(strip.gives.map((s) => ({ ...s }))); say2(`Took: ${strip.gives.map(told).join(', ')}${more}${all ? '' : FULL_}`); if (mine || !by) return; onward = true; grip.start(by); // on to the next one, as long as the key is held
  };
  let place_: Block | CarSpot | CampChest | null = null;
  /** The box you are at, when there is nobody and nothing to search, and which of your seeds is next. */
  const bed = () => (corpse() || spot() ? null : bedBy(yards, player));
  let bed_: Bed | null = null, sow = 0, hours = land.clock.hours;
  const seed = () => { const s = pack.seeds(); return s.length ? s[sow % s.length] : null; };
  const noise = (what: 'plant' | 'water' | 'pick') => { const a = new Audio(`${import.meta.env.BASE_URL}assets/garden/sounds/${what}.mp3`); a.volume = 0.6; void a.play().catch(() => {}); if (what === 'water') setTimeout(() => a.pause(), 1300); };
  const tended = () => { const b = bed_!; bed_ = null; const said = tendTo(b, seed()); if (said) say2(said); };
  /** The one thing there is to do at this box. `crop`: what you would plant. What came of it, in words. */
  const tendTo = (b: Soil, crop: CropId | null): string => {
    const job = jobAt(b, !!pack.count('fertilizer'));
    if (job === 'plant' && crop && plant(b, crop)) { pack.take(seedOf(crop)); noise('plant'); return `Planted ${CROPS[crop].name}. Now it needs water`; }
    if (job === 'water' && water(b)) { noise('water'); return `Watered. The ${CROPS[b.crop!].name} need${b.crop === 'corn' || b.crop === 'lettuce' || b.crop === 'yarrow' ? 's' : ''} about ${hoursLeft(b)} more hours`; }
    if (job === 'feed' && enrich(b)) { pack.take('fertilizer'); noise('plant'); return `Fertilizer dug in. The ${CROPS[b.crop!].name} need${b.crop === 'corn' || b.crop === 'lettuce' || b.crop === 'yarrow' ? 's' : ''} about ${hoursLeft(b)} more hours`; }
    if (job !== 'pick' || !b.crop) return '';
    const got = (did('grow'), pick(b)!), more: Stack[] = [{ id: got.crop, n: got.n }, ...(got.fiber ? [{ id: 'fiber' as const, n: got.fiber }] : []), { id: seedOf(got.crop), n: got.seeds }];
    const all = take(more); noise('pick'); return `Picked: ${more.map(told).join(', ')}${all ? '' : FULL_}`;
  };
  /** The boxes you built yourself, and what there is to do at one. */
  const ownBoxes = () => placed_.filter((p): p is Placed & { soil: Soil } => !!p.soil);
  const boxUses = (b: Soil): { list: Choice[]; also: string; last?: Choice[] } => {
    const job = jobAt(b, !!pack.count('fertilizer')), name = b.crop ? CROPS[b.crop].name : '', does = (say: string, crop: CropId | null = null): Choice => ({ say, act: () => tendTo(b, crop) });
    if (job === 'plant') { const all = pack.seeds(); return { list: all.map((c) => does(`plant ${CROPS[c].name}`, c)), also: all.length ? '' : '. An empty planter box. You need seeds' }; }
    const now = job === 'pick' ? does(`pick the ${name}`) : job === 'water' ? does(`water the ${name}`) : job === 'feed' ? { ...does(`dig in the fertilizer. The ${name} will grow faster`), how: 'sow' as const } : null;
    return { list: now ? [now] : [], last: [{ say: `pull up the ${name}`, how: 'take', act: () => { uproot(b); noise('pick'); return 'The box is empty again'; } }], also: now ? '' : `. ${name[0].toUpperCase()}${name.slice(1)}, about ${hoursLeft(b)} hours to go` };
  };
  /** Several things to do with what you are looking at: the wheel goes through them. `key`: starts over when it is something else. */
  let turn_ = 0, about_ = '', offered_ = -1e9; // offered_: when a choice of several was last on the screen
  type Offer = { key: string; list: Choice[]; none?: string; /** Said after it. */ also?: string; cell?: number };
  const oneOf = ({ key, list, none, also = '' }: Offer): Chore => {
    if (key !== about_) { about_ = key; turn_ = 0; }
    if (!list.length) return { hint: none ?? '' };
    if (list.length > 1) offered_ = performance.now();
    const i = turn_ % list.length, c = list[i];
    return { hint: `${keyFor('search')} to ${c.say}${list.length > 1 ? `. ${keyFor('swap')} for more (${i + 1} of ${list.length})` : ''}${also}`, now: c.now, how: c.how ?? deedFor(c.say).how, ...(c.long ? { long: c.long } : {}), act: () => { const said = c.act(); if (said) say2(said); } };
  };
  const swing = (p: Panel, { opened } = nearest().by) => { opened[p] = !opened[p]; sounds.latch(opened[p]); if (p === 'tailgate') restand(); return ''; };
  /** What you could do to the truck, if you are looking at it from near enough. */
  const atTruck = (): Offer | null => {
    const { by, far } = nearest();
    if (ride) return atSeat();
    if (fitting || far > 6 || fly || down || asleep || (towed?.t === by && !towed.drive.still)) return null;
    const them = together?.truck(), taken = them && trucks[them.car] === by ? them.seat : null;
    const { car: truck, opened, seat } = by;
    const flat = Math.cos(player.pitch), look = fromCar(truck, seat, { x: player.x, y: player.eyeY, z: player.z }, { x: -Math.sin(player.yaw) * flat, y: Math.sin(player.pitch), z: -Math.cos(player.yaw) * flat });

    const part = panelAt(look.eye, look.ahead, 1.7, opened, !!truck.parts.roof), cell = opened.tailgate ? cellAt(look.eye, look.ahead, 3.2, truck.bed, truckViews[trucks.indexOf(by)].bed.lying()) : null;
    if (cell && (!part || cell.far <= part.far)) {
      const list = choices(truck.bed, cell.cell, pack, carry, canCut(pack), shoulder, atFeet).map((c): Choice => ({ ...c, act: () => { const said = c.act(); truckViews[trucks.indexOf(by)].bed.show(truck.bed); arms.keep(); sounds.scuff(); return said; } }));
      return { key: `bed ${cell.cell}`, list, cell: cell.cell, also: `. Bed: ${loadText(truck.bed)}`, none: `${carry ? noRoom(truck.bed, { game: carry }) ?? '' : pack.stacks.some((k) => item(k.id).kind !== 'part') ? 'There is no room on that side of the bed' : 'Nothing in your pack to load'}. Bed: ${loadText(truck.bed)}` };
    }
    if (!part) return null;
    const tune: Choice[] = carry ? [] : [{ say: 'change its parts', act: () => { openFit(by); return ''; } }], first = pack.stacks.some((s) => isPart(s.id));
    if (part.what === 'side') return { key: 'side', list: tune, also: opened.tailgate ? '' : '. Open the tailgate to load it', none: opened.tailgate ? '' : 'Open the tailgate to load the truck' };
    if (part.what === 'roof') return carry ? null : { ...lidOffer(by, truck.roof, ROOF), key: 'roof' };
    const { what } = part, rigging = (act: () => void) => () => { act(); truckViews[trucks.indexOf(by)].view.rig(truck); sounds.scuff(); return ''; };
    if (what === 'hood' && truck.parts.hood && !opened.hood) {
      if (carry) return { key: 'rack', list: truck.hood ? [] : [{ say: `lay the ${NATURE[carry.kind].name} on the hood rack`, act: rigging(() => { truck.hood = carry; shoulder(null); }) }], none: 'There is an animal on the hood rack already' };
      const g = truck.hood, { name = '' } = g ? NATURE[g.kind] : {};
      if (g) return { key: 'rack', list: [...(canCut(pack) ? [{ say: `butcher the ${name}`, act: () => { const got = butcher(g, pack, atFeet); did('hunt'); lived('game', { what: name }); rigging(() => { truck.hood = null; })(); sounds.cut(); return got; } }] : []), { say: `lift the ${name} off`, act: rigging(() => { truck.hood = null; shoulder(g); }) }, ...tune] };
    }
    const name = what === 'left' || what === 'right' ? 'door' : what;
    return { key: what, list: [...(first ? tune : []), ...(what === 'left' && !carry && taken !== 'wheel' ? [{ say: 'get in', act: () => { getIn(by); return ''; } }] : []), ...(what === 'right' && !carry && together?.room.peer && taken !== 'beside' ? [{ say: taken === 'wheel' ? `get in beside ${NAME}` : 'get in on this side', act: () => { getBeside(by); return ''; } }] : []), { say: `${opened[what] ? 'shut' : 'open'} the ${name}`, act: () => swing(what, by) }, ...(first ? [] : tune)].sort((a, b) => Number(b.say.startsWith('get in')) - Number(a.say.startsWith('get in'))) };
  };
  const lidOffer = (by: Truck, all = by.car.box, at?: Place): Offer => ({ key: 'glovebox', list: [...(all.length > 1 ? [{ say: `take everything ${at?.on === 'on' ? 'off' : 'from'} ${at?.name ?? 'the glovebox'}`, act: () => clearOut(all, pack) }] : []), ...rummage(all, pack, at)].map((c): Choice => ({ ...c, act: () => { const said = c.act(); arms.keep(); truckViews[trucks.indexOf(by)].view.rig(by.car); sounds.scuff(); return said; } })), none: at ? 'The roof rack is empty' : 'The glovebox is empty' });
  /** How the other player is, or null if nobody is here. */
  const mateIs = (): MateIs | null => { const p = together?.theirs(); return p && together!.room.peer ? { health: p.more.hp ?? 100, bad: !!p.more.bad, down: p.s.down } : null; };
  /** The other player, down or hurt, and you close enough to do something about it. */
  const atMate = (): Offer | null => {
    const m = twin.object.visible ? mateIs() : null; if (!m || ride || fitting || carry || fly || down || asleep || together!.theirs()!.more.ride || Math.abs(apart.y - player.y) > 1.6) return null;
    const near = () => Math.hypot(apart.x - player.x, apart.z - player.z), does = canDo(m, near(), pack); if (!does) return null;
    if ('up' in does) return { key: 'mate down', list: [{ say: `help ${NAME} up`, how: 'help', long: LIFTS, act: () => { if (!mateIs()?.down || near() > 2.6) return `${NAME} is not there any more`; together!.aid({ up: true }); return `${NAME} is back on their feet. That wound still needs seeing to`; } }] };
    const low = Math.max(0.45 * apart_.crouched, 1.15 * apart_.prone); camera.getWorldDirection(ahead); if (!inLine(camera.position, ahead, apart, { x: apart.x, y: apart.y + 1.62 - low, z: apart.z })) return null;
    if ('nothing' in does) return { key: 'mate hurt', list: [], none: `${NAME} is hurt, and you have nothing for a wound` };
    const { id, n, heals } = does.dress; return { key: 'mate hurt', list: [{ say: `patch ${NAME} up with: ${told({ id, n })}`, how: 'press', long: DRESSING, act: () => { if (mateIs()?.down || near() > KEEPS_STILL) return `${NAME} moved away`; if (!pack.spend(id, n)) return ''; together!.aid({ heals, with: id }); return `You patched ${NAME} up`; } }] };
  };
  /** Your companion, if you are looking at them from near enough. */
  const atFriend = (): Offer | null => {
    if (together) return atMate();
    if (!friend || friend.aboard || friend.trek || ride || fitting || carry || fly || down || asleep || Math.hypot(friend.walker.x - player.x, friend.walker.z - player.z) > 2.6) return null;
    const { mind, walker: w } = friend, low = mind.down !== null, near = Math.hypot(w.x - player.x, w.z - player.z);
    if (low) return near < 1.9 ? { key: 'friend down', list: [{ say: `help ${NAME} up`, act: () => { mind.rise(true); moment('helped'); return `${NAME} is back on their feet`; } }] } : null;
    camera.getWorldDirection(ahead); if (!inLine(camera.position, ahead, w, friend.eye())) return null;
    if (!mind.met) return { key: 'friend new', list: [{ say: `ask ${NAME} to come along`, act: () => { mind.met = true; mind.order = 'follow'; return `${NAME} comes along. ${keyFor('call')} to have them wait or come, hold it for more`; } }] };
    const hurt = mind.health < 60 ? `. ${NAME} is hurt` : '';
    return { key: 'friend', list: [{ say: `talk to ${NAME}`, act: () => { talkTo(); return ''; } }], also: hurt };
  };
  const pressing = new Hold<Action>(HOLD);
  const canTalk = () => friend.mind.met && friend.mind.down === null && !down && !asleep && !fly && !fitting && !ride?.wiring;
  const mateNow_ = () => { const { mind } = friend; return { order: mind.order, down: mind.down !== null, aboard: friend.aboard, trek: friend.trek, trip: mind.trip, back: mind.trip ? clockText(mind.trip.back % 24) : '', task: mind.task, robbing: friend.robbing, ...(friend.helping ? { helping: friend.helping } : {}), brings: friend.brings, stance: mind.stance }; };
  const withMe = () => friend.aboard || (!friend.trek && Math.hypot(friend.walker.x - player.x, friend.walker.z - player.z) < 5);
  /** What they gathered or brought for you, and have not handed over yet. What you asked them for. How many pieces they mended. */
  const haul = new Map<ItemId, number>(), keeps = (id: ItemId, n: number) => { if (n) haul.set(id, (haul.get(id) ?? 0) + n); }; let asked_: Helps | null = null, mended_ = 0;
  const FULLPACK = () => `${NAME}'s pack is full. Take something from them first`, busyMate = () => (friend.mind.trip ? `${NAME} is out${friend.away ? `, back about ${clockText(friend.mind.trip.back % 24)}` : ''}` : friend.aboard ? 'Stop and let them out first' : friend.trek ? `${NAME} is on the way to you` : '');
  /** Something to do near here. */
  const setTo = (t: Task): string => {
    const { mind } = friend, { gives, told } = TASKS[t], no = busyMate(); if (no) return no;
    if (gives ? !carries(mind.pack, gives) : t === 'search' && laden(mind.pack)) return FULLPACK();
    if (t === 'logs' && !axeIn(mind.pack)) return `${NAME} needs an axe for that`;
    if (t === 'tend') { if (!rackBy(friend.walker)) return `${NAME} ${TASKS[t].none}`; friend.begin(t); mind.order = 'wait'; return `${NAME} ${told}`; }
    mended_ = 0; friend.begin(t); return `${NAME} ${told}`;
  };
  /** Where they keep to while they come along. */
  const keepTo = (s: Keeps): string => { const { mind } = friend; if (friend.mind.trip) return busyMate(); friend.stop(); const to = mind.order === 'follow' && mind.stance === s ? 'easy' : s; mind.order = 'follow'; mind.stance = to; return `${NAME} ${STANCE[to].told}`; }; // the same order twice: as they like again
  /** You see to their wound with something of yours. */
  const patchMate = (): string => { const { mind } = friend, r = pack.remedy(100 - mind.health); if (!r) return 'You have nothing for a wound'; if (!withMe()) return `Get closer to ${NAME}`; if (mind.health >= 100) return `${NAME} is not hurt`; pack.take(r); mind.health = Math.min(100, mind.health + item(r).heals!); sounds.scuff(); return `${NAME} is better off. You used: ${ITEMS[r].name}`; };
  /** They hand you what you need: here, or they come over with it. */
  const helpOut = (what: Helps): Stack[] => {
    const from = friend.mind.pack, one = (id: ItemId | null | undefined, n = 1): Stack[] => { if (!id) return []; const went = n - pack.add({ id, n }); from.spend(id, went); return went ? [{ id, n: went }] : []; };
    if (what === 'medic') return one(from.remedy(100 - health)); if (what === 'ammo') return sum(from.stacks.filter((s) => ITEMS[s.id].kind === 'ammo')).flatMap((s) => one(s.id, s.n));
    const by = what === 'drinks' ? 'wets' as const : 'feeds' as const, [best] = from.stacks.filter((s) => (what === 'drinks') === (ITEMS[s.id].kind === 'water') && item(s.id)[by]).sort((a, b) => item(b.id)[by]! - item(a.id)[by]!); return one(best?.id);
  };
  const handMe = (what: Helps): string => { if (friend.trek || friend.aboard || withMe()) { const got = friend.trek ? [] : helpOut(what); if (got.length) sounds.scuff(); return got.length ? `${NAME} gives you: ${got.map(told).join(', ')}` : friend.trek ? busyMate() : 'Your pack is full'; } asked_ = what; friend.bring(); return `${NAME} brings it over`; };
  /** How the two of you are doing, for their advice. `all`: also what lies around here, which takes a moment to count. */
  const lookOver = (all: boolean): Look => {
    const { mind } = friend, now = land.clock.hours, hour = land.clock.hour, stock = stockOf(stores()), bill: Record<string, number> = {}, hurt_ = built!.all.filter((p) => !p.town && mends(p) && Math.hypot(p.x - player.x, p.z - player.z) < 60);
    if (!built!.free) for (const p of built!.plans) for (const [k, n] of Object.entries(costOf(p.kind, p.mat))) bill[k] = (bill[k] ?? 0) + n;
    return {
      you: { ...tally(pack.stacks), health, food: needs.food, water: needs.water, loaded: arms.rounds }, them: { ...tally(mind.pack.stacks), health: mind.health, full: laden(mind.pack) },
      horde: raid.on ? 0 : hoursTo(now, raid.stood), plans: built!.plans.length, lacks: lacking(bill, stock), broken: hurt_.length, mends: hurt_.length > 0 && enough_(mends(hurt_[0])!, stock),
      homeless: (hour >= 17.5 || hour < 5) && !(home && Math.hypot(home.x - player.x, home.z - player.z) < 260) && !pack.count('bedroll') && !pack.count('sleepbag'), near: all ? unsearched().filter((h) => Math.hypot(h.at.x - player.x, h.at.z - player.z) < 60).length : 0,
    };
  };
  /** Does what one of their ideas is about. */
  const carryOut = (d: Idea): string => { if (d.do === 'fetch') return goOut(d.want); if (d.do === 'task') return setTo(d.task); if (d.do === 'give') return handMe(d.what); if (d.do === 'heal') return patchMate(); matePage.turn('packs'); if (playing()) openMate(); else matePage.show(); return ''; };
  /** Where they could find it: anywhere not searched yet, or only places that could have what you asked for. */
  const placesFor = (want?: Want) => unsearched().filter((h) => !want || couldHold(want, h.place.spot!, looked.get(called(h.place)), goodsAt(h.place))), named = (w: Want) => WANTS[w].name.replace(/^A /, 'a ').toLowerCase();
  /** Away for some game hours. */
  const goOut = (want?: Want, rush = false): string => {
    const { mind, walker: w } = friend; if (mind.trip) return `${NAME} is on the way out`;
    if (mind.health < WELL) return `${NAME} is too hurt to go out alone`;
    if (laden(mind.pack)) return `${NAME}'s pack is full. Take something from them first`;
    if (horde.all.some((k) => k.here && k.mind.state !== 'dead' && k.mind.state !== 'wander' && Math.hypot(k.walker.x - w.x, k.walker.z - w.z) < 25)) return `Not with the dead this close`;
    const to = pickPlaces(placesFor(want), w, player, PLACES_A_TRIP); if (!to.length) return want ? `Nowhere left around here to look for ${named(want)}` : 'Every place around here has been searched';
    const trip = plan(land.clock.hours, to.length, Math.hypot(to.at(-1)!.at.x - w.x, to.at(-1)!.at.z - w.z), want, rush); friend.send(trip); return `${NAME} heads out${want ? ` to look for ${named(want)}` : ''}, back about ${clockText(trip.back % 24)}`;
  };
  /** Told to empty their pack: what they do not need themselves lies at their feet. */
  const layDown = (): string => {
    if (!withMe() || friend.aboard) return `Get closer to ${NAME}`; const { mind } = friend, got = spareOf(mind.pack.stacks, mind.weapon).flatMap(({ id, n }) => pullFrom(mind.pack, id, n)); if (!got.length) return `${NAME} has nothing to spare`;
    const { x, y, z } = friend.walker; spill(bags, got, { x, y, z }); fewer_(bags, player); downTo(20); bagsDrawn.show(bags); sounds.scuff(); return `${NAME} puts down: ${got.map(told).join(', ')}`;
  };
  const giveMe = (): string => { if (!withMe()) return `Get closer to ${NAME}`; const { mind } = friend, some = spareOf(mind.pack.stacks, mind.weapon).length > 0, got = giveOver(mind.pack, pack, mind.weapon); if (got.length) sounds.scuff(); return got.length ? `${NAME} gives you: ${got.map(told).join(', ')}` : some ? 'Your pack is full' : `${NAME} has nothing to spare`; };
  /** Everything about them, on a page of its own. */
  const openMate = () => { opened = 'mate'; sounds.scuff(); menu.want('mate', '#mate button'); pause(); };
  /** How things are between you, for the switches in the small menu and on their page. */
  const mateState = (): Mate => {
    const { mind } = friend, out = mind.trip !== null, next = out ? undefined : advise(lookOver(false)).find((t) => t.deed)?.deed;
    return { order: mind.order, stance: mind.stance, manner: mind.manner, task: mind.task, talks: mind.talks, weapon: mind.weapon, blades: mind.pack.blades(), out, busy: out ? '' : busyMate(), here: withMe(), hatchet: !!axeIn(mind.pack), full: laden(mind.pack), patch: mind.health < 100 && !!pack.remedy(100 - mind.health), broken: built!.all.some((p) => !p.town && mends(p)), rack: !!rackBy(friend.walker), ...(next ? { next } : {}) };
  };
  /** Does what one of those switches is for. What to say about it. */
  const mateDo = (d: Does): string => {
    const { mind } = friend;
    if (d.do === 'keep') return mind.order === 'follow' && mind.stance === d.stance ? `${NAME} ${STANCE[d.stance].told}` : keepTo(d.stance); if (d.do === 'back') return order();
    if (d.do === 'wait') return mind.order === 'wait' ? `${NAME} already waits` : friend.trek || friend.aboard ? busyMate() : (friend.stop(), order());
    if (d.do === 'fight') { mind.manner = d.manner; return `${NAME} ${MANNER[d.manner].told}`; } if (d.do === 'talk') { mind.talks = d.talks; return `${NAME} ${TALKS[d.talks].told}`; }
    if (d.do === 'near') { if (mind.task !== d.task) return setTo(d.task); friend.stop(); return `${NAME} stops`; } if (d.do === 'get') return goOut(d.want);
    if (d.do === 'blade') return mind.wield(d.blade) ? `${NAME} has the ${MELEE[d.blade].name.toLowerCase()} ready` : `${NAME} is in the middle of a swing`;
    if (d.do === 'spare') return giveMe(); if (d.do === 'patch') return patchMate(); if (d.do === 'help') return handMe(d.what);
    matePage.turn(d.do === 'packs' ? 'packs' : 'orders'); openMate(); return '';
  };
  /** The small menu over the game. The mouse is free while it is up, and the world goes on, as with your phone. `from_`: how far off they were when it came up. */
  const mateMenu = createMateMenu($('talkmenu'), () => ({ name: NAME, doing: mateDoing(mateNow_()), health: Math.round(friend.mind.health), cols: columnsOf(mateState()) }), (p) => {
    const { do: what } = p.does; if (what === 'packs' || what === 'page') { shutMenu(false); mateDo(p.does); return null; }
    const said = mateDo(p.does); if (friend.mind.trip) { shutMenu(); say2(said); return null; } return said;
  }, () => (hands.pad ? `${padName('A', hands.sony)} to choose, ${padName('B', hands.sony)} to close` : '')); let from_ = 0, relook = 0;
  const offMate = () => Math.hypot(friend.walker.x - player.x, friend.walker.z - player.z);
  const talkTo = () => {
    if (together || !canTalk() || ride || carry || using.now) return openMate(); built!.close(); release(); sounds.click(); from_ = friend.aboard ? 0 : offMate(); relook = 0;
    mateMenu.show(); steps.spend(); presses.spend(sticks.down); canvas.style.cursor = ''; freeMouse();
  };
  /** `back`: the mouse goes back to the game. */
  const shutMenu = (back = true) => { if (!mateMenu.on) return; mateMenu.hide(); presses.spend(sticks.down); steps.spend(); if (back) { release(); canvas.style.cursor = 'none'; grab(); } };
  const talkOver = (dt: number) => {
    if (mateMenu.on) { if (!canTalk() || ride || fly || calm < 0.4 || offMate() > Math.max(5, from_ + 5)) shutMenu(); else if ((relook -= dt) <= 0) { relook = 0.3; mateMenu.update(); } }
    if (ring.on && (!on('call') || !canTalk())) pickOrder(ring.shut());
    const p = pressing.update(dt, on); if (p) { if (p.held && canTalk()) openRing(); else say2(order()); }
  };
  /** The orders that stand round the middle of your screen while you hold the key. */
  const ring = createOrders($('orders')), pickOrder = (o: Order | null) => { if (!o || !canTalk()) return; const said = o.no ?? o.act(); if (said) say2(said); };
  /** What you look at, and what they could do with it: one of the dead, something to search, a tree, or a spot to stand on. */
  const thatOne = (): Order | null => {
    camera.getWorldDirection(ahead); const from = camera.position, far = cast(from, ahead, 45, world)?.distance ?? null, w = friend.walker; let foe: Seen | null = null, least = 0.06;
    for (const [one, s] of seenBy) { if (!one.here || one.mind.state === 'dead') continue; const x = one.head.x - from.x, y = one.head.y - 0.45 - from.y, z = one.head.z - from.z, d = Math.hypot(x, y, z) || 1, off = Math.acos(Math.min(1, (x * ahead.x + y * ahead.y + z * ahead.z) / d)); if (d < 40 && off < least && (far === null || d < far + 1)) { least = off; foe = s; } }
    if (foe) { const f = foe; return { icon: 'apart', label: 'Get that one', about: `${NAME} goes for the one you look at`, act: () => { friend.stop(); friend.mind.told = f; return `${NAME} goes for it`; } }; }
    if (far === null) return null; const at = { x: from.x + ahead.x * far, y: from.y + ahead.y * far, z: from.z + ahead.z * far };
    const h = unsearched().filter((q) => Math.hypot(q.at.x - at.x, q.at.z - at.z) < 1.1).sort((a, b) => Math.hypot(a.at.x - at.x, a.at.z - at.z) - Math.hypot(b.at.x - at.x, b.at.z - at.z))[0];
    if (h) { const s = h.stands.find((q) => !push(q.x, q.z, 0.25)); if (s) return { icon: 'search', label: 'Search that', about: `${NAME} looks through ${nameOf_(h.place)}`, act: () => { if (laden(friend.mind.pack)) return FULLPACK(); const by = route.clear(w, s) ? undefined : goBy(w, s, (a, b) => route.clear(a, b)) ?? undefined; friend.begin('search', { what: h, at: h.at, stand: s, reach: 0.4, ...(by ? { by } : {}) }, true); return `${NAME} looks through ${nameOf_(h.place)}`; } }; }
    let prop: Prop | null = null, t = far + 0.5; for (const p of props_) { if (Math.abs(p.x - from.x) > 46 || Math.abs(p.z - from.z) > 46) continue; const d = inSight(p.points, p.y0, p.y1, from, ahead, t); if (d !== null && d < t && stripNow(p)) { prop = p; t = d; } }
    if (prop) { const p = prop, strip = stripNow(p)!, c = atProp(p, w), no = before_(p) ?? (toolFor(strip.tool, (id) => friend.mind.pack.count(id)) === null ? `${NAME} needs ${NEEDS[strip.tool]} for that` : c ? undefined : `${NAME} cannot get to it`); return { icon: 'parts', label: 'Take that apart', about: `${NAME} takes the ${strip.name} apart: ${inWords(strip.gives)}`, no, act: () => { friend.begin('strip', c!, true); return `${NAME} takes the ${strip.name} apart`; } }; }
    const tree = valley.trunksNear(at.x, at.z, 0.4).find((t) => t.top === Infinity); if (tree) { const c = cutting(tree); return { icon: 'wood', label: 'Cut that tree down', about: `${NAME} cuts it up into logs and brings them to you`, no: tree.r > 0.6 ? 'That one is too big for them' : axeIn(friend.mind.pack) ? undefined : `${NAME} needs an axe for that`, act: () => { friend.begin('logs', c); return `${NAME} cuts that one down`; } }; }
    if (ahead.y > 0.05 || valley.waterDepthAt(at.x, at.z) > 0.4) return null; const spot = push(at.x, at.z, 0.35, at.y) ?? at;
    return { icon: 'there', label: 'Wait over there', about: `${NAME} goes to the spot you look at and stands there`, act: () => { friend.hold(spot); return `${NAME} goes there and waits`; } };
  };
  const openRing = () => {
    const { mind } = friend, tips = advise(lookOver(true)), idea = tips.find((t) => t.deed), out = mind.trip !== null, no = busyMate() || undefined, that = no ? null : thatOne();
    const keep = (s: Exclude<Keeps, 'easy'>): Order => ({ icon: s, label: STANCE[s].say, about: STANCE[s].about, on: mind.order === 'follow' && mind.stance === s, ...(out ? { no } : {}), act: () => keepTo(s) });
    const job = (t: Task, icon: Icon): Order => ({ icon, label: TASKS[t].order, about: TASKS[t].about, on: mind.task === t, ...(no ? { no } : {}), act: () => { if (mind.task !== t) return setTo(t); friend.stop(); return `${NAME} stops`; } });
    ring.open([
      out ? { icon: 'come', label: 'Come back now', about: `${NAME} turns round, with what they have so far`, act: order } : idea ? { icon: 'idea', label: idea.label!, about: idea.say, act: () => carryOut(idea.deed!) } : { icon: 'idea', label: 'No idea', about: '', no: 'All is well', act: () => '' },
      that ?? { icon: 'there', label: 'Go there', about: '', no: no ?? 'Look at a spot, a tree, something to search or one of the dead', act: () => '' },
      keep('apart'), keep('back'), keep('close'), job('fiber', 'fiber'), job('wood', 'wood'), job('search', 'search'),
    ], NAME, mateDoing(mateNow_()), out ? '' : `\u201c${tips[0].say}\u201d`);
  };
  /** The nearest thing of this kind near them that has something left, and where they stand for it. The same trees, plants and rocks as yours. */
  const nearestOf = (task: Task, from: Pt, not: Set<unknown>): Search | null => {
    const wood = task === 'wood', off = (p: Pt) => Math.hypot(p.x - from.x, p.z - from.z), all: (Pt & { r?: number })[] = wood ? valley.trunksNear(from.x, from.z, NEAR).filter((t) => t.top === Infinity) : (task === 'stones' ? rocks : soft).all(from.x, from.z, NEAR);
    for (const p of all.filter((q) => !not.has(plant_(q)) && !bareNow(q) && Math.hypot(q.x - player.x, q.z - player.z) < TETHER - 4).sort((a, b) => off(a) - off(b)).slice(0, 14)) {
      const d = off(p) || 1, r = (p.r ?? valley.trunksNear(p.x, p.z, 0.1).find((t) => t.top < Infinity)?.r ?? 0.1) + 0.5, stand = { x: p.x + ((from.x - p.x) / d) * r, z: p.z + ((from.z - p.z) / d) * r }; if (valley.waterDepthAt(stand.x, stand.z) > 0.3 || push(stand.x, stand.z, 0.25)) continue;
      const c: Search = { what: plant_(p), at: { x: p.x, z: p.z }, stand, reach: 0.5, does: wood ? 'take' : 'rummage' }; if (route.clear(from, stand)) return c; const by = goBy(from, stand, (a, b) => route.clear(a, b)); if (by) return { ...c, by };
    }
    return null;
  };
  /** Trees they cut down themself. Cutting one: from your side of it, so it falls away from you. */
  const theirs_ = new Set<Down>(), cutting = (t: Pt & { r: number }): Search => { const x = t.x - player.x, z = t.z - player.z, d = Math.hypot(x, z) || 1; return { what: `cut:${plant_(t)}`, at: { x: t.x, z: t.z }, stand: { x: t.x - (x / d) * (t.r + 0.75), z: t.z - (z / d) * (t.r + 0.75) }, reach: 0.45, does: 'chop', long: 0.8 * Math.ceil(chops(t.r, axeIn(friend.mind.pack) ?? 'hatchet') * 0.75) }; };
  const timber = (from: Pt, not: Set<unknown>): Search | 'wait' | null => {
    const d = downed_.find((q) => theirs_.has(q) && !not.has(q)); if (d) { if (!d.landed) return 'wait'; const on_ = Math.min(3, d.high * 0.35), p = { x: d.x + d.dir.x * on_, z: d.z + d.dir.z * on_ }, side = (from.x - p.x) * -d.dir.z + (from.z - p.z) * d.dir.x >= 0 ? 0.95 : -0.95; return { what: d, at: p, stand: { x: p.x - d.dir.z * side, z: p.z + d.dir.x * side }, reach: 0.6, does: 'chop', long: 4 }; }
    const off = (p: Pt) => Math.hypot(p.x - from.x, p.z - from.z);
    for (const t of valley.trunksNear(from.x, from.z, NEAR).filter((q) => q.top === Infinity && q.r > 0.09 && q.r < SLIM && !not.has(`cut:${plant_(q)}`) && Math.hypot(q.x - player.x, q.z - player.z) > 3 && Math.hypot(q.x - player.x, q.z - player.z) < TETHER - 4).sort((a, b) => off(a) - off(b)).slice(0, 10)) {
      const c = cutting(t), dir = { x: (t.x - c.stand.x) / (t.r + 0.75), z: (t.z - c.stand.z) / (t.r + 0.75) }; if (push(c.stand.x, c.stand.z, 0.25) || built!.all.some((p) => under(t, dir, 22, p, 3.5)) || insides.some((s) => under(t, dir, 24, heart(s), 7))) continue; // not on to a house
      if (route.clear(from, c.stand)) return c; const by = goBy(from, c.stand, (a, b) => route.clear(a, b)); if (by) return { ...c, by };
    }
    return null;
  };
  /** Where they stand to work on a piece of what you built. */
  const atPiece = (p: Built, from: Pt): Search => { const { v } = into(p, from.x, from.z), far = Math.hypot(from.x - p.x, from.z - p.z) || 1, k = Math.min(far, 2.5) / far; return { what: p, at: { x: p.x, z: p.z }, stand: isWall_(p.kind) ? spotOn(p, 0, v > 0 ? 1.1 : -1.3) : { x: p.x + (from.x - p.x) * k, z: p.z + (from.z - p.z) * k }, reach: 0.7 }; };
  const toMend = (from: Pt & { y: number }, not: Set<unknown>): Search | null => {
    const p = built!.all.filter((q) => !q.town && !not.has(q) && mends(q) && Math.abs(q.y - from.y) < 2.5 && Math.hypot(q.x - from.x, q.z - from.z) < 40).sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z))[0]; if (!p || !enough_(mends(p)!, stockOf(stores()))) return null;
    const c: Search = { ...atPiece(p, from), does: 'hammer' }; if (route.clear(from, c.stand)) return c; const by = goBy(from, c.stand, (a, b) => route.clear(a, b)); return by ? { ...c, by } : c;
  };
  /** Where they stand to take something apart, and with what. `what`: its name, and how much of it is gone already. */
  const atProp = (p: Prop, from: Pt): Search | null => {
    const strip = stripNow(p), tool = strip ? toolFor(strip.tool, (id) => friend.mind.pack.count(id)) : null; if (!strip || tool === null) return null; const off = (q: Pt) => Math.hypot(q.x - from.x, q.z - from.z), out = 0.5;
    const spots = p.points.map((a, i) => { const c = p.points[(i + 1) % p.points.length], x = (a.x + c.x) / 2, z = (a.z + c.z) / 2, L = Math.hypot(c.x - a.x, c.z - a.z) || 1, side = ((c.z - a.z) * (x - p.x) - (c.x - a.x) * (z - p.z)) / L > 0 ? out : -out; return { x: x + ((c.z - a.z) / L) * side, z: z - ((c.x - a.x) / L) * side }; }).filter((q) => !push(q.x, q.z, 0.25, p.s ? p.s.floor : p.y0 + 0.1)).sort((a, b) => off(a) - off(b));
    const how = { what: `${p.key}|${p.it ? off_(p.it).length : 0}`, at: { x: p.x, z: p.z }, reach: 0.45, long: strip.long, ...(strip.tool === 'hammer' ? { does: 'hammer' as const } : strip.tool === 'hands' || strip.tool === 'blade' ? { does: 'take' as const } : { does: 'wrench' as const, with: tool }) };
    for (const stand of spots) if (route.clear(from, stand)) return { ...how, stand }; for (const stand of spots) { const by = goBy(from, stand, (a, b) => route.clear(a, b)); if (by) return { ...how, stand, by }; }
    return null;
  };
  /** On their own only what stands outside, and nothing close to what you built. */
  const toStrip = (from: Pt, not: Set<unknown>): Search | null => {
    const off = (p: Pt) => Math.hypot(p.x - from.x, p.z - from.z), mine = built!.all.filter((q) => !q.town);
    for (const p of props_.filter((q) => q.it && !not.has(`${q.key}|${off_(q.it).length}`) && off(q) < NEAR && Math.hypot(q.x - player.x, q.z - player.z) < TETHER - 4 && !before_(q) && !mine.some((m) => Math.hypot(m.x - q.x, m.z - q.z) < 9)).sort((a, b) => off(a) - off(b)).slice(0, 14)) { const c = atProp(p, from); if (c) return c; }
    return null;
  };
  /** The drying rack near them, and the boxes beside it. */
  const rackBy = (from: Pt) => placed_.filter((p) => p.id === 'drying_rack' && Math.hypot(p.x - from.x, p.z - from.z) < 30).sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z))[0], boxesBy = (r: Pt) => holding().filter((b) => Math.hypot(b.x - r.x, b.z - r.z) < 14 && !b.shut).map((b) => b.pack);
  const HANGS_UP = ['raw', 'fish', 'hide', 'wetRags', 'leg', 'ribs', 'rabbit', 'pelt', 'salted'] as const; let tended_ = 0;
  const toTend = (from: Pt): Search | 'wait' | null => {
    const r = rackBy(from); if (!r || friend.mind.order !== 'wait') return null; const has = [friend.mind.pack, ...boxesBy(r)];
    if (!(roomOnRack(r) && HANGS_UP.some((id) => has.some((p) => p.count(id)))) && !(r.dry?.some((h) => isDone(h) && has.some((p) => p.room(DRIES[h.id].to) >= dryN(h.id))))) return 'wait';
    const side = (from.x - r.x) * Math.sin(r.yaw) + (from.z - r.z) * Math.cos(r.yaw) >= 0 ? 0.85 : -0.85, stand = { x: r.x + Math.sin(r.yaw) * side, z: r.z + Math.cos(r.yaw) * side }, c: Search = { what: `rack ${tended_}`, at: { x: r.x, z: r.z }, stand, reach: 0.5, does: 'rummage' };
    if (route.clear(from, stand)) return c; const by = goBy(from, stand, (a, b) => route.clear(a, b)); return by ? { ...c, by } : 'wait';
  };
  const tends = () => { tended_++; const r = rackBy(friend.walker); if (!r) return; const all = [...boxesBy(r), friend.mind.pack]; for (const p of all) if (readyOn(r)) offRack(r, p); for (const id of HANGS_UP) for (const p of all) hang(r, id, p); racksDrawn.update(player); };
  /** They are done with one of those. */
  const gathered = (task: Task, what: unknown, /** It is for you, so they bring it. Else it goes into what you build. */ yours_ = true) => {
    const theirs = friend.mind.pack, more = (id: ItemId, n: number) => { const got = packs(theirs, id, n); if (yours_) keeps(id, got); return got; };
    if (task === 'tend') return tends();
    if (task === 'mend') { const p = what as Built, cost = built!.all.includes(p) ? mends(p) : null; if (cost && payFrom(stores(), cost)) { built!.mend(p); mended_++; } return; }
    if (task === 'strip') { const [key] = (what as string).split('|'), p = props_.find((q) => q.key === key), strip = p && stripNow(p); if (!p || !strip) return; const rest = strip.gives.map((g) => ({ id: g.id, n: g.n - more(g.id, g.n) })).filter((g) => g.n > 0); undo(p); if (rest.length) { spill(bags, rest, { ...friend.walker }); bagsDrawn.show(bags); } if (Math.hypot(player.x - p.x, player.z - p.z) < 30) { chips({ x: p.x, y: (p.y0 + p.y1) / 2, z: p.z }, sortOf(strip), 1); if (strip.tool === 'wrench') sounds.clank(0.4); else sounds.crack(0.4); } return; }
    if (task === 'logs') {
      if (typeof what !== 'string') { const d = what as Down; d.logs -= more('log', d.logs); d.branches -= more('branch', d.branches); sounds.crack(0.5); if (!d.logs) { theirs_.delete(d); takeDown(d); } return; }
      const [x, z] = what.slice(4).split(',').map(Number), t = valley.trunksNear(x, z, 0.3).find((q) => q.top === Infinity && `cut:${plant_(q)}` === what), axe = axeIn(theirs) ?? 'hatchet', d = t && topple(t, friend.walker, 1, axe); if (d) theirs_.add(d); if (d && wearOut(theirs, axe, chops(t.r, axe))) say2(`${NAME}’s ${ITEMS[axe].name.toLowerCase()} broke`); return;
    }
    const [n, back] = task === 'wood' ? [axeIn(theirs) ? BY_HATCHET : BY_HAND, GROWS] : task === 'fiber' ? [FIBER, GROWS] : [theirs.count('hammer') ? CHIPPED : CHIPS, 2 * GROWS]; if (more(TASKS[task].gives!, n)) picked.set(what as string, land.clock.hours + back); if (Math.hypot(player.x - friend.walker.x, player.z - friend.walker.z) < 14) noise('pick');
  };
  /** How they get there: straight, or by a spot on the way. */
  const wayTo = (c: Search, from: Pt): Search | null => { if (route.clear(from, c.stand)) return c; const by = goBy(from, c.stand, (a, b) => route.clear(a, b)); return by && { ...c, by }; };
  /** The nearest free spot round something that they can get to. */
  const roundIt = (at: Pt, r: number, from: Pt, c: Omit<Search, 'at' | 'stand' | 'reach'>): Search | null => { const off = (p: Pt) => Math.hypot(p.x - from.x, p.z - from.z); for (const stand of Array.from({ length: 8 }, (_, i) => ({ x: at.x + Math.sin((i * Math.PI) / 4) * r, z: at.z + Math.cos((i * Math.PI) / 4) * r })).filter((p) => !push(p.x, p.z, 0.25) && valley.waterDepthAt(p.x, p.z) < 0.3).sort((a, b) => off(a) - off(b)).slice(0, 4)) { const w = wayTo({ ...c, at: { x: at.x, z: at.z }, stand, reach: 0.5 }, from); if (w) return w; } return null; };
  /** What they have at hand for what you build: their pack, and your boxes near by. */
  const atHand_ = (): Pack[] => [friend.mind.pack, ...holding().filter((b) => !b.shut && Math.hypot(b.x - player.x, b.z - player.z) < HELPS.near).map((b) => b.pack)], spare_ = (at: Pt & { y: number }) => (s: Stack[]) => { spill(bags, s, { x: at.x, y: at.y, z: at.z }); bagsDrawn.show(bags); }, atFeet = (s: Stack[]) => spare_(player)(s);
  /** When you hit this one last. */
  const hitAt_ = new WeakMap<Animal, number>();
  /** What they put into what you marked out, or put up once all of it is there. */
  const toSite = (from: Pt, not: Set<unknown>): Search | null => {
    const off = (p: Pt) => Math.hypot(p.x - from.x, p.z - from.z);
    for (const s of sites.filter((q) => off(q) < HELPS.near).sort((a, b) => off(a) - off(b))) {
      const what = `site ${s.id} ${s.x} ${s.z} ${JSON.stringify(s.has)}`; if (not.has(what) || (isFull(s) ? notYet(s) : !wouldFit(s, atHand_()).length)) continue;
      const c = roundIt(s, offFrom(s), from, { what, does: nailed(s.id) ? 'hammer' : 'rummage', long: 1.8, doing: `Helping with the ${labelOf(s.id).toLowerCase()}`, then: () => { if (sites.includes(s)) say2(putIn(s, atHand_(), NAME)); } }); if (c) return c;
    } return null;
  };
  /** An animal you shot and left alone, or laid down by the rack. Only once you have a rack: then they know what you are after. */
  const toCut = (from: Pt, not: Set<unknown>): Search | null => {
    const theirs = friend.mind.pack, blade = bladeIn(theirs), now = performance.now(), by = (p: Pt) => Math.hypot(p.x - player.x, p.z - player.z), racks_ = placed_.filter((p) => p.id === 'drying_rack'); if (!blade || !racks_.length || using.now) return null;
    const cut = (g: Game & Pt & { y: number }, there: () => boolean, gone: () => void): Search | null => (not.has(g) || Math.hypot(g.x - from.x, g.z - from.z) > HELPS.near || !cutsOf(g.kind, blade).some((s) => theirs.room(s.id)) ? null : roundIt(g, 0.95, from, { what: g, does: 'rummage', long: cutSecs(g.kind, blade), doing: `Cutting up the ${NATURE[g.kind].name}`, then: () => { const got = there() ? carve(g.kind, theirs, spare_(g), g.buck) : null; if (!got) return; gone(); if (by(g) < 30) sounds.cut(); say2(`${NAME} cut up the ${NATURE[g.kind].name}: ${got.map(told).join(', ')}`); } }));
    for (const a of herds.animals) { const hit = a.state === 'dead' && !a.taken ? hitAt_.get(a) : undefined; if (hit === undefined || (a.bleeds && !ends_.has(a) && tracking()) || now - hit < (by(a) < 3 ? HELPS.beside : HELPS.leaves) * 1000) continue; const c = cut(a, () => !a.taken && a.state === 'dead', () => herds.take(a)); if (c) return c; }
    for (const l of laid) { if (by(l) < 3 || !racks_.some((r) => Math.hypot(r.x - l.x, r.z - l.z) < 8)) continue; const c = cut(l, () => laid.includes(l), () => { laid.splice(laid.indexOf(l), 1); showLaid(); }); if (c) return c; }
    return null;
  };
  /** A rabbit in a snare near your rack: they take it out, skin it, and set the snare again. */
  const rabbits_ = HERE === 'rockport' ? ROCKPORT_HERDS : HERDS;
  const toSnare = (from: Pt, not: Set<unknown>): Search | null => {
    const theirs = friend.mind.pack, blade = bladeIn(theirs); if (!blade) return null; const racks_ = placed_.filter((p) => p.id === 'drying_rack'), off = (p: Pt) => Math.hypot(p.x - from.x, p.z - from.z);
    for (const s of placed_.filter((p) => p.trap && p.trap.is !== 'set' && off(p) < SNARE.camp && racks_.some((r) => Math.hypot(r.x - p.x, r.z - p.z) < SNARE.camp)).sort((a, b) => off(a) - off(b))) {
      const t = s.trap!, what = `snare ${s.x} ${s.z} ${t.is} ${t.n}`; if (not.has(what)) continue;
      const c = roundIt(s, 0.7, from, { what, does: 'rummage', long: 2 + (t.is === 'rabbit' ? cutSecs('rabbit', blade) : 0), doing: 'Looking after the snare', then: () => {
        if (!placed_.includes(s) || t.is === 'set') return; if (t.is === 'rabbit') { carve('rabbit', theirs, spare_(s)); say2(`${NAME} took a rabbit out of the snare`); }
        if (sprung(t)) setAgain(t); else built!.takeAway(s); snaresDrawn.show(placed_); sounds.scuff();
      } }); if (c) return c;
    } return null;
  };
  /** The meat and the hide they carry go on the rack. */
  const toHang = (from: Pt, not: Set<unknown>): Search | null => {
    const r = rackBy(from), theirs = friend.mind.pack, ids = (['raw', 'hide', 'leg', 'ribs', 'rabbit', 'pelt'] as const).filter((id) => theirs.count(id)), what = `hang ${ids.map((id) => theirs.count(id)).join()} ${r?.dry?.length ?? 0}`; if (!r || !ids.length || !roomOnRack(r) || not.has(what)) return null;
    const side = (from.x - r.x) * Math.sin(r.yaw) + (from.z - r.z) * Math.cos(r.yaw) >= 0 ? 0.85 : -0.85;
    return wayTo({ what, at: { x: r.x, z: r.z }, stand: { x: r.x + Math.sin(r.yaw) * side, z: r.z + Math.cos(r.yaw) * side }, reach: 0.5, does: 'rummage', doing: 'Hanging up the meat', then: () => { const up = ids.flatMap((id) => { const n = placed_.includes(r) ? hang(r, id, theirs) : 0; return n ? [{ id, n }] : []; }); racksDrawn.update(player); if (up.length) { sounds.scuff(); say2(`${NAME} hung up: ${up.map(told).join(', ')}`); } } }, from);
  };
  /** What is missing for what you marked out. What you still have to work, rope and planks, they bring to you as fiber and logs. */
  const toFetch = (from: Pt, not: Set<unknown>): Search | null => {
    const { mind } = friend; if (mind.order !== 'follow' || mind.stance === 'close') return null; const at = atHand_(), n = (all: Pack[]) => (id: ItemId) => all.reduce((k, p) => k + p.count(id), 0), s = sites.find((q) => !isFull(q) && Math.hypot(q.x - from.x, q.z - from.z) < HELPS.near), p = s || built!.free ? null : built!.plans[0];
    const wants = s ? gets(missing(s), n(at), n([pack, ...at])) : p ? gets(costOf(p.kind, p.mat), n([pack, ...at]), n([pack, ...at])) : []; if (haul.size && !wants.some((w) => w.brings)) { friend.bring(); return null; }
    for (const { id, task, brings } of wants) {
      if (!carries(mind.pack, id) || (task === 'logs' && !axeIn(mind.pack))) continue; const c = task === 'logs' ? timber(from, not) : nearestOf(task, from, not); if (c === 'wait') return null;
      if (c) return { ...c, doing: `Getting ${{ wood: 'branches', fiber: 'plant fiber', logs: 'logs', stones: 'stones' }[task as 'wood']} for what you build`, then: () => gathered(task, c.what, brings) };
    }
    if (haul.size) friend.bring(); return null;
  };
  /** They look out for you, bring you what you need badly, and say what is on their mind now and then. */
  const lookouts = new Lookout<Seen>(), nudge = new Nudge(), kept_ = { ...(saved?.friend ?? FIRST), said: saved?.friend.said ?? {}, ...(saved && !saved.kitted ? { pack: [...saved.friend.pack, ...BROUGHT.filter((b) => !saved.friend.pack.some((h) => h.id === b.id))] } : {}) }, memory = new Memory(kept_.lived), inside_ = new Heart(Math.random, kept_.said, memory), watch_ = new Watch(), way_ = new Along(); let at_now = '', looks_ = 0, care_ = 0, lent_ = 0, /** Seconds since they last went off to find something for you, and which line is next. */ ran_ = 1e3, line2_ = 0, /** The door you opened last. */ ajar_: Door | null = null;
  /** Something just happened, or stands right in front of you, that they may have a remark about. */
  const moment = (m: Moment, facts?: Facts) => { if (performance.now() > mourning && friend.mind.met && !friend.trek && (friend.aboard || Math.hypot(friend.walker.x - player.x, friend.walker.z - player.z) < 25)) inside_.saw(m, facts); };
  /** Something for the two of them to look back on. */
  const lived = (k: LivedKind, more: Partial<Lived> = {}) => { if (friend.mind.met && !friend.trek && (friend.aboard || Math.hypot(friend.walker.x - player.x, friend.walker.z - player.z) < 40)) memory.add({ k, d: day(), h: Math.round(land.clock.hour * 10) / 10, at: spotNow(), ...more }); };
  /** The place with a name you are at, or near enough to say so. */
  const namedBy = (reach: number) => LAND.viewpoints.map((v) => ({ name: v.name, d: Math.hypot(v.pos.x - player.x, v.pos.z - player.z) })).filter((v) => v.d < reach).sort((a, b) => a.d - b.d)[0]?.name ?? null;
  const spotNow = (): string => { if (mine_()) return 'home'; const s = ride ? null : within({ x: player.x, y: player.y + 0.5, z: player.z }); return s && s.plan !== 'house' ? `the ${SHOP_WORDS[s.plan]}` : namedBy(170) ?? TOWNS[HERE].name; };
  /** What fills your pack and is hardly worth it. */
  const clutter = (): Facts => { const most = pack.stacks.filter((s) => ['can', 'bottle', 'stones', 'branch', 'fiber'].includes(s.id)).map((s) => ({ id: s.id, n: pack.count(s.id) })).sort((a, b) => b.n - a.n)[0]; return most && most.n >= 5 ? { what: `${most.n < 100 ? spoken(most.n) : most.n} ${most.id === 'fiber' ? 'bits of plant' : ITEMS[most.id].name.toLowerCase()}` } : {}; };
  /** How they feel, and what they say that is not about the job. */
  const feelings = (dt: number, foes: Seen[]) => {
    const { mind, walker: w } = friend; if (!mind.met || friend.trek || asleep || fly) return; const gap = Math.hypot(w.x - player.x, w.z - player.z), hour = land.clock.hour, clear_ = foes.reduce((n, f) => Math.min(n, Math.hypot(f.x - player.x, f.z - player.z)), 1e3), at = { x: player.x, y: player.y + 0.5, z: player.z };
    for (const { m, facts } of watch_.update(dt, {
      free: playing() && !using.now && !phone.out && !built!.on && !fitting && !place_ && !line && !down && !sat, y: player.y, grounded: player.grounded || player.climbing !== null, crouched: player.crouched, speed: player.speed, yaw: player.yaw, pitch: player.pitch, depth: ride ? 0 : inWater(player.x, player.z), clear: clear_,
      wall: () => Math.abs(player.pitch) < 0.5 && cast(camera.position, camera.getWorldDirection(ahead), 1.9, world) !== null, them: () => gap < 4 && !friend.aboard && !!inLine(camera.position, camera.getWorldDirection(ahead), w, friend.eye()),
      drives: ride ? Math.abs(ride.drive.speed) : null, off: !!ride && (ride.drive.under === UNDER.grass || ride.drive.under === UNDER.wet), plan: ride ? null : within(at)?.plan ?? null, day: day(),
    })) moment(m, facts);
    if ((looks_ -= dt) <= 0) { looks_ = 3; const trip = way_.update(namedBy(75), land.clock.hours, ride !== null); if (trip) lived('trip', trip); at_now = spotNow(); }
    if (ajar_) { const p = before(ajar_, player); if (!ajar_.open) ajar_ = null; else if (Math.hypot(p.x - player.x, p.z - player.z) > 16) { ajar_ = null; moment('doors'); } }
    const s = inside_.update(dt, {
      who: other(who), talks: mind.talks, hour, night: isNight(hour), indoors: !!shelter({ x: w.x, y: w.y + 0.5, z: w.z }), fire: friend.warm, danger: raid.on || foes.some((f) => f.hunts && Math.min(Math.hypot(f.x - player.x, f.z - player.z), Math.hypot(f.x - w.x, f.z - w.z)) < 28), horde: until(nightOf(land.clock.hours)) === 0 && nightOf(land.clock.hours) > raid.stood, stood: raid.stood,
      health, down: down > 0, theirs: mind.health, theirsDown: mind.down !== null, drives: ride && friend.aboard ? Math.abs(ride.drive.speed) : null, gap: friend.aboard ? 1 : gap, comes: player.speed < 0.4 && gap < 14 && mind.order === 'follow' && !mind.task,
      day: day(), at: at_now, sat: sat !== null, still: player.speed < 0.2, clear: clear_, rounds: arms.guns().length ? arms.rounds : null,
      free: talks_ <= 0 && performance.now() > mourning && (!line || (!line.bite && dull_ > 30)) && !using.now && !phone.out && !built!.on && !fitting && !place_ && arms.reloading === null,
    }); mind.mood = inside_.mood.is; if (!s) return; if (s.say === null) { friend.comeUp(); return; }
    speak(s.say, s.who && HEROES[s.who].name); if (!s.who) friend.speaks(reads(s.say) + 0.4);
  };
  const minding = (dt: number, foes: Seen[]) => {
    const { mind, walker: w } = friend; if (!mind.met || friend.trek || mind.down !== null || down || asleep || fly) return;
    if (!ride && Math.hypot(w.x - player.x, w.z - player.z) < 40) { const t = lookouts.update(dt, player, foes, mind.order === 'wait' ? 'close' : mind.stance, (f) => clear(friend.eye(), { x: f.x, y: f.one.head.y - 0.25, z: f.z })); if (t) speak(t); }
    if ((care_ += dt) < 1.5) return; const went = care_; care_ = 0; lent_ += went; ran_ += went; if (ride || friend.aboard) return;
    // a wound of yours comes before anything else they are at
    const danger = foes.reduce((n, k) => (k.hunts ? Math.min(n, Math.hypot(k.x - player.x, k.z - player.z)) : n), 1e3), near_ = Math.hypot(w.x - player.x, w.z - player.z) < 40;
    const does = tools.safe || mind.trip || friend.tending || !near_ ? null : care({ health, yours: tally(pack.stacks).medic, theirs: dressing(mind.pack, 100 - health) !== null, danger, calm, horde: raid.on || (hoursTo(land.clock.hours, raid.stood) ?? 99) < 1, since: ran_ });
    if (friend.tending || mind.trip?.rush) return; // one thing at a time
    if (does === 'dress') { if (mind.task) friend.stop(); if (!friend.brings) friend.bring(); return; }
    if (does === 'go') { if (mind.task) friend.stop(); const said = goOut('medicine', true); ran_ = mind.trip ? 0 : ran_ - 20; if (mind.trip) { speak(STAY[line2_++ % STAY.length]); say2(said); return; } }
    if (!friend.brings && !mind.task && (haul.size || (lent_ > 25 && !tools.safe && lends({ ...tally(pack.stacks), health, food: needs.food, water: needs.water, loaded: arms.rounds }, tally(mind.pack.stacks))))) friend.bring();
    if (foes.some((f) => f.hunts && Math.hypot(f.x - player.x, f.z - player.z) < 35)) return; const t = nudge.update(went, advise(lookOver(false))); if (t) speak(t);
  };
  /** Come with me, or wait here. */
  const order = (): string => {
    if (together) return together.room.peer ? `${NAME} is played by somebody else` : 'Nobody else is here yet';
    const { mind } = friend;
    if (!mind.met) return 'Nobody to call yet';
    if (mind.down !== null) return `${NAME} is down. Go and help them up`;
    if (friend.aboard) { if (!ride!.drive.still) return 'Stop first'; friend.out(ride!.t.car); friend.hold(friend.walker); return `${NAME} gets out and waits here`; }
    if (mind.trip) { friend.recall(); mind.order = 'follow'; return `${NAME} turns round`; }
    if (friend.trek) return `${NAME} is on the way`;
    if (mind.task) { friend.stop(); mind.order = 'follow'; return `${NAME} is coming`; }
    if (mind.order === 'follow') { friend.hold(friend.walker); return `${NAME} waits here`; }
    mind.order = 'follow'; return `${NAME} is coming`;
  };
  /** When you last shot or swung at something. */
  let shotAt = -Infinity;
  /** You clicked on them, with nothing going on that a click could be meant for. */
  const calmMate = () => !using.now && !on('aim') && calm > 5 && performance.now() - shotAt > 5000 && atFriend()?.key === 'friend' && !horde.all.some((k) => k.here && k.mind.state !== 'dead' && k.mind.state !== 'wander' && Math.hypot(k.walker.x - player.x, k.walker.z - player.z) < 30);
  /** What you are looking at that has several things to do with it. Your companion stands close to you, so often in front of the thing you mean. A word with them comes after a door or the truck, and not at all where there is something else to do: the click and the call key are still there. */
  const atHand = (): Offer | null => {
    const f = atFriend(); if (f && f.key !== 'friend' && f.list.length) return f;
    const o = atTruck() ?? atWay(); if (!f || !o) return o ?? (f && !(corpse() || spot() || bed() || chore()?.act) ? f : null);
    return o.list.length ? { ...o, list: [...o.list, ...f.list] } : f;
  };
  /** From the seat you can reach the glovebox, once it has stopped. */
  const atSeat = (): Offer | null => {
    if (!ride || ride.wiring || (ride.own && !ride.drive.still) || out()) return null; // whoever only sits there has their hands free
    camera.getWorldDirection(ahead);
    const { eye, ahead: way } = fromCar(ride.t.car, ride.drive.sits, camera.position, ahead);
    if (lidAhead(eye, way, 2) !== null) return lidOffer(ride.t);
    const { t } = ride; return ride.own || towed?.t === t || !ride.drive.still ? null : { key: 'over', list: [{ say: 'slide over to the wheel', now: true, act: () => { ride = null; getIn(t, true); return ''; } }] };
  };
  /** The vehicle menu: you step back and see the whole truck, and try parts on it. */
  type Fit = { t: Truck; menu: Fitting; eye: Vector3; way: Quaternion };
  let fitting: Fit | null = null;
  const openFit = (t: Truck) => {
    if (!free() || ride || carry) return;
    t.opened.hood = false; restand(); using.stop(); release(); stance.mode = 'stand';
    const { car, seat } = t, at = (left: number, on: number, up: number) => { const p = onCar(car, left, on); return new Vector3(p.x, seat.y + on * seat.ahead + left * seat.across + up, p.z); }, mid = at(0, 0.5, 0.95), near = Math.sign(fromCar(car, seat, player, { x: 0, y: 0, z: 0 }).eye.x) || 1;
    const spots = [near, -near].map((s) => { const e = at(s * 3, 4.9, 2.05); e.y = Math.max(e.y, floorAt(e.x, e.z) + 1.1); return e; }), eye = spots.find((e) => clear(e, at(0, 2.9, 1.4))) ?? spots[0];
    // it stands to the right of the menu
    const aim = mid.clone().sub(eye), left = new Vector3(aim.z, 0, -aim.x).normalize(), way = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(eye, mid.addScaledVector(left, 0.85), new Vector3(0, 1, 0)));
    fitting = { t, menu: new Fitting(car, pack), eye, way }; easing = EASE; sounds.latch(true);
  };
  const closeFit = () => { if (!fitting) return; const { t } = fitting; fitting = null; easing = EASE; truckViews[trucks.indexOf(t)].view.rig(t.car); fitView.show(null, ''); sounds.latch(false); };
  const fitHelp = () => { const k = keyFor, { menu } = fitting!; return `${k('forward')} and ${k('back')} for the slot, ${k('left')} and ${k('right')} for the part${menu.changed ? `. ${k('search')} to ${menu.trying ? 'fit it' : 'take it off'}` : ''}. ${k('leanRight')} to close`; };
  const fits = () => {
    const { t, menu } = fitting!;
    if (tapped.has('leanRight') || down || t === ride?.t || (towed?.t === t && !towed.drive.still)) return closeFit();
    if (tapped.has('forward')) menu.move(-1); if (tapped.has('back')) menu.move(1); if (tapped.has('left')) menu.turn(-1); if (tapped.has('right')) menu.turn(1);
    if (tapped.has('search') && menu.changed) { const { ok, say } = menu.apply(); say2(say); if (ok) carSounds.thud(3); }
    truckViews[trucks.indexOf(t)].view.rig(t.car, menu.preview); fitView.show(menu, fitHelp());
  };
  const roadAt = roadsUnder(LAND.roads ?? []);
  /** What is under a wheel. */
  const underWheel = (x: number, z: number, y: number) => (deckAt(x, z, y) > -Infinity ? UNDER.road : roadAt(x, z) ?? (valley.waterDepthAt(x, z) > 0.03 ? UNDER.wet : UNDER.grass));
  /** One that is not driven here. */
  const follower = (t: Truck) => new Followed(t.car, sits(t.car, floorAt), floorAt, underWheel);
  const theirSounds = together ? createCarSounds() : null;
  /** Only in a new game (`world/cars/leaving.ts`). */
  let gone_ = atStore && !saved ? { car: new Leaving(wayOut(...wayOutOf(LAND.roads ?? []))), view: createMovingCar(LEAVES_, await weather), sounds: createCarSounds(), goes: false, from: land.clock.hours, t: 0 } : null; if (gone_) { scene.add(gone_.view.object); gone_.view.place(gone_.car.pose, 0, valley.heightAt, 0); }
  const driveOff = (dt: number) => {
    const g = gone_!, { car } = g, runs = g.goes && (playing() || live.on); if (runs) { g.t += dt; const late = (land.clock.hours - g.from) / land.clock.speed - g.t; if (late > 3) { g.t += late; car.skip(late); } car.update(dt, [player, ...(friend.object.visible ? [friend.walker] : [])]); }
    if (car.over) { scene.remove(g.view.object); g.sounds.run(null); gone_ = null; return; }
    const p = car.pose, far = Math.hypot(p.x - camera.position.x, p.z - camera.position.z), loud = heard(far); g.view.place(p, car.rolled, valley.heightAt, far); g.sounds.run(runs && car.speed > 0.1 && loud > 0 ? { speed: car.speed, slip: 0, loose: car.loose ? 1 : 0, wade: 0 } : null, loud);
    if (runs && !ride && !fly && Math.abs(player.y - valley.heightAt(p.x, p.z)) < 1.6) { const q = car.push(player, BODY); if (q) { player.x = q.x; player.z = q.z; } }
  };
  /** The truck you are in, as the other one is told. */
  const aboard = (): Aboard | null => {
    if (!ride) return null; const car = trucks.indexOf(ride.t), { own: d } = ride, goes = playing() || live.on; if (!d) return { car, seat: 'beside' };
    return { car, seat: 'wheel', go: { x: d.at.x, y: d.y, z: d.at.z, yaw: d.at.yaw, pitch: d.pitch, lean: d.lean, speed: goes ? d.speed : 0, slide: goes ? d.slide : 0, turn: goes ? d.turn : 0, steer: d.steer, engine: ride.engine, lit: lights.lit(ride.engine, isNight(land.clock.hour)), stopping } };
  };
  /** They let go of the wheel, or are gone: it stands there. */
  const towEnds = () => {
    if (!towed) return; const { t, drive, fresh } = towed; towed = null; theirTops = null; drive.follow(null, 0); if (fresh) Object.assign(t.car, t.rest); if (!together!.room.peer) t.rest = { x: t.car.x, z: t.car.z, yaw: t.car.yaw };
    restand(); truckViews[trucks.indexOf(t)].view.place(t.car, t.seat); route.forget(t.car.x, t.car.z, 5); theirSounds!.run(null); if (ride?.t === t && !ride.own) { ride.drive = follower(t); ride.engine = false; }
  };
  /** Every frame, before you or anything else looks at it: the truck the other one drives goes where they say. */
  const towing = (dt: number) => {
    const k = menu.started ? together!.truck() : null, t = k ? trucks[k.car] : undefined, no = k && t ? yields(aboard(), k, together!.room.first) : null;
    if (no) { const r = ride!; if (no === 'out') getOut(true); else { quit(true); ride = { ...r, own: null, drive: follower(r.t), engine: false, wiring: null, bent: 0 }; } say2(`${NAME} was quicker`); }
    const go = k && t && k.seat === 'wheel' && !(ride?.own && ride.t === t) ? k.go : null; if (towed && (!go || towed.t !== t)) towEnds(); if (!go || !t) return;
    if (!towed) { towed = { t, drive: follower(t), engine: false, lit: false, stopping: false, fresh: false }; route.forget(t.car.x, t.car.z, 5); restand(); if (ride?.t === t) ride.drive = towed.drive; }
    const { drive } = towed, { car } = t, far = Math.hypot(go.x - player.x, go.z - player.z), wet = deckAt(go.x, go.z, go.y) === -Infinity ? valley.waterDepthAt(go.x, go.z) : 0; Object.assign(towed, { engine: go.engine, lit: go.lit, stopping: go.stopping });
    drive.follow(go, dt); t.seat = drive.sits; theirTops = climbs(carSolids(car, drive.sits, t.opened)); const { view } = truckViews[k!.car]; view.drive(drive, go.engine);
    const over = ride || fly || Math.abs(drive.speed) < 0.2 || Math.abs(player.y - drive.y) > 1.5 || player.y - floorAt(player.x, player.z, player.y) > 0.35 ? null : aside(car, player, BODY, drive.speed, dt); if (over) Object.assign(player, push(over.x, over.z, BODY, player.y, false) ?? over);
    if (far < 120) { const { hour } = land.clock; dust.drive(dt, drive, 0.1 + 0.9 * Math.min(1, Math.max(0, Math.min(hour - 5, 21 - hour) / 2)), wet); }
    const beside = ride?.t === t, near = beside ? 1 : Math.max(0, 1 - far / 70) ** 2; theirSounds!.run(near > 0.01 ? { speed: drive.speed, slip: drive.slip, loose: drive.under.loose, wade: wet } : null, near);
    if (k!.knock && near > 0.05) { theirSounds!.thud(k!.knock); if (beside) { shake(Math.min(1, k!.knock / 9), 0.4, 180); outside.knock(k!.knock); feel.kick(-0.012 * Math.min(6, k!.knock), (Math.random() - 0.5) * 0.05); } }
  };
  const getIn = (t: Truck, over = false) => {
    if (ride || !free() || using.now || asleep) return;
    outside.reset();
    const drive: Drive = new Drive(t.car, {
      ...valley, heightAt: floorAt, wallPush: (x, z, r, feet) => push(x, z, r, feet, 'theirs'), waterDepthAt: (x, z) => (deckAt(x, z, drive?.y ?? Infinity) > valley.heightAt(x, z) ? 0 : valley.waterDepthAt(x, z)),
    }, (x, z) => underWheel(x, z, drive.y), () => (loadOf(t.car.bed) + extra(t.car)) * 0.4536);
    truckViews[trucks.indexOf(t)].view.object.add(wiresModel.object);
    lights.reset(); ride = { t, own: drive, drive, engine: false, wiring: new Wiring(t.car.wired), turned: { yaw: 0, pitch: 0 }, bent: 0, door: EASE * 0.8, shown: 9, loud: 0, fright: 0 };
    if (!over) { t.opened.left = true; sounds.latch(true); } t.opened.hood = false; stance.mode = 'stand'; stays.aim = false; stays.lean = 0; easing = EASE; restand(); route.forget(t.car.x, t.car.z, 5);
  };
  /** On the passenger's side, whoever drives. */
  const getBeside = (t: Truck) => {
    if (ride || !free() || using.now || asleep) return; outside.reset(); using.stop();
    ride = { t, own: null, drive: towed?.t === t ? towed.drive : follower(t), engine: false, wiring: null, turned: { yaw: 0, pitch: 0 }, bent: 0, door: EASE * 0.8, shown: 9, loud: 0, fright: 0 };
    t.opened.right = true; stance.mode = 'stand'; stays.aim = false; stays.lean = 0; easing = EASE; sounds.latch(true); restand();
  };
  /** A moment beside the driver. It goes on while your menu is up: they do not wait for you. */
  const besideThem = (dt: number) => {
    const r = ride!, { t } = r, by = towed?.t === t ? towed : null, d = r.drive; r.engine = !!by?.engine; r.loud = r.engine ? LOUD.idle + (LOUD.drive - LOUD.idle) * Math.min(1, Math.abs(d.speed) / 15) : 0;
    if (r.door > 0 && (r.door -= dt) <= 0) { t.opened.right = false; sounds.latch(false); restand(); } r.shown -= dt;
    if (r.engine && now_ - shook > 90) { const v = shakeAt(d.speed, d.under.loose, d.slip); if (v) { shook = now_; shake(v * 0.5, v, 105); } }
    const at = onCar(t.car, BESIDE_.eye.x, BESIDE_.eye.z); Object.assign(player, { x: at.x, y: d.y, z: at.z, yaw: t.car.yaw + Math.PI + r.turned.yaw, pitch: r.turned.pitch, speed: 0, running: false, grounded: true });
  };
  /** Out of the seat, wherever that leaves you. */
  const quit = (stay = false) => {
    if (!ride) return;
    const { t, own } = ride; ride = null; if (own && !stay) t.rest = { x: t.car.x, z: t.car.z, yaw: t.car.yaw }; rideTops = null; wiresView.show(null); wiresModel.update(0, null); carSounds.crank(false); carSounds.run(null);
    restand(); truckViews[trucks.indexOf(t)].view.place(t.car, t.seat); route.forget(t.car.x, t.car.z, 5);
  };
  const getOut = (anyhow = false) => {
    if (!ride) return;
    const { t, own, drive, turned } = ride, door = own ? 'left' as const : 'right' as const, spot = stepOut(t.car, { ...valley, heightAt: floorAt, wallPush: (x, z, r, feet) => push(x, z, r, feet, own ? 'theirs' : false) }, drive.y, own ? 1 : -1);
    if (!anyhow && !drive.still) return say2(own ? 'Stop first' : `Wait until ${NAME} stops`);
    if (!anyhow && !spot) return say2('There is no room to get out here');
    const at = spot ?? t.car; t.opened[door] = true; setTimeout(() => { if (ride?.t !== t && t.opened[door]) { t.opened[door] = false; sounds.latch(false); restand(); } }, 700);
    friend.out(t.car); quit(); player.place(at.x, at.z, t.car.yaw + Math.PI + turned.yaw, 0); if (!anyhow) easing = EASE; sounds.latch(true);
  };
  const wiresModel = createWiresModel(); wiresModel.object.position.copy(WIRED); wiresModel.object.rotation.set(0.2, Math.PI, 0); wiresModel.update(0, null);
  const crashed = (v: number) => { if (v > 3) moment('crash'); carSounds.thud(v); shake(Math.min(1, v / 9), 0.4, 180); outside.knock(v); feel.kick(-0.012 * Math.min(6, v), (Math.random() - 0.5) * 0.05); const hard = HARD + tough(ride!.t.car.parts); if (v > hard) struck((v - hard) * 4, 'You crashed'); };
  /** A moment at the wheel, or under it. */
  const riding = (dt: number, forward: number, strafe: number) => {
    const r = ride!, { t, own: drive } = r, car = t.car; if (!drive) return besideThem(dt);
    if (!playing() && !live.on) { carSounds.run(null); carSounds.crank(false); return; }
    if (r.door > 0 && (r.door -= dt) <= 0) { t.opened.left = false; sounds.latch(false); }
    r.shown -= dt;
    const w = r.wiring;
    if (w) {
      const ready = r.door <= 0 && !down, did = ready ? w.update(dt, on('left'), on('right'), pack.count('screwdriver') > 0) : null, cranks = ready && w.turning;
      r.turned.yaw = r.turned.pitch = 0; wiresModel.update(dt, w, did); wiresView.show(ready ? w : null, keyFor('left'), keyFor('right')); carSounds.crank(cranks, w.fill);
      if (did === 'left' || did === 'right') { carSounds.spark(); shake(0.2 + 0.5 * w.fill, 0.3, 70); feel.kick(-0.004, did === 'left' ? 0.006 : -0.006); }
      if (did === 'started') { carSounds.crank(false); r.wiring = null; if (outer) easing = EASE; r.engine = car.wired = true; r.shown = 9; }
      r.loud = cranks ? LOUD.crank : 0;
    }
    if (!r.wiring) { wiresView.show(null); wiresModel.update(dt, null); }
    r.bent += ((r.wiring && r.door <= 0 ? 1 : 0) - r.bent) * (1 - Math.exp(-dt * 6));
    const held = asking_ !== null, go = held ? (Math.abs(drive.speed) > 0.7 ? -Math.sign(drive.speed) : 0) : r.engine && !down ? forward : 0; stopping = r.engine && (on('jump') || (go * drive.speed < 0 && Math.abs(drive.speed) > 0.5));
    drive.update(dt, { go, turn: -strafe, brake: !r.engine || down > 0 || on('jump') || (held && Math.abs(drive.speed) < 1.5) }, r.engine);
    if (r.engine && now_ - shook > 90) { const v = shakeAt(drive.speed, drive.under.loose, drive.slip); if (v) { shook = now_; shake(v * 0.5, v, 105); } }
    if (r.engine) r.loud = LOUD.idle + (LOUD.drive - LOUD.idle) * Math.max(Math.abs(go), Math.min(1, Math.abs(drive.speed) / 15));
    if (drive.knocked > 1.5) crashed(drive.knocked); drive.knocked = 0;
    rideTops = climbs(carSolids(car, drive.sits, t.opened));
    const vx = drive.speed * Math.sin(car.yaw) + drive.slide * Math.cos(car.yaw), vz = drive.speed * Math.cos(car.yaw) - drive.slide * Math.sin(car.yaw), fast = Math.hypot(vx, vz);
    for (const one of horde.all) {
      const k = one.walker; if (!one.here || one.mind.state === 'dead' || Math.abs(k.y - drive.y) > 1.8 || !inWay(car, k.x, k.z, 0.3)) continue;
      if (fast > 2.5) { const hit = knock(car, vx, vz, k.x, k.z); horde.runDown(one, hit.v, hit.spin); if (fast > 6) moment('hood'); drive.slow(0.07 * gentle(car.parts)); carSounds.thud(5); feel.kick(-0.02, (Math.random() - 0.5) * 0.03); } else { const q = rideTops.push(k.x, k.z, BODY, k.y); if (q) Object.assign(k, q); }
    }
    if (fast > 4) for (const a of herds.animals) if (a.state !== 'dead' && Math.hypot(a.x - car.x, a.z - car.z) < 4 && inWay(car, a.x, a.z, 0.3)) { wounded(a, 999, car, 'head'); drive.slow(a.kind === 'bear' ? 0.5 : a.kind === 'rabbit' ? 0 : 0.18); carSounds.thud(a.kind === 'rabbit' ? 2 : 7); }
    if (r.engine && (r.fright -= dt) <= 0) { r.fright = 1; herds.scare(car, 45); }
    truckViews[trucks.indexOf(t)].view.drive(drive, r.engine);
    { const { hour } = land.clock, day = Math.min(1, Math.max(0, Math.min(hour - 5, 21 - hour) / 2)); dust.drive(dt, drive, 0.1 + 0.9 * day, deckAt(car.x, car.z, drive.y) === -Infinity ? valley.waterDepthAt(car.x, car.z) : 0); }
    carSounds.run({ speed: drive.speed, slip: drive.slip, loose: drive.under.loose, wade: valley.waterDepthAt(car.x, car.z) * Number(deckAt(car.x, car.z, drive.y) === -Infinity) });
    // you go where it goes
    const at = onCar(car, SEAT.x, SEAT.z); Object.assign(player, { x: at.x, y: drive.y, z: at.z, yaw: car.yaw + Math.PI + r.turned.yaw, pitch: r.turned.pitch, speed: 0, running: false, grounded: true });
  };
  /** The camera in the seat, and the way to and from it, so getting in and out is not a jump. */
  let easing = 0; const was_ = { p: new Vector3(), q: new Quaternion() }, begun = { p: new Vector3(), q: new Quaternion() }, aimed = new Euler(0, 0, 0, 'YXZ'), faced = new Quaternion();
  const sitting = () => {
    if (fitting) { camera.position.copy(fitting.eye); camera.quaternion.copy(fitting.way); }
    if (!ride) return;
    const { object } = truckViews[trucks.indexOf(ride.t)].view, { turned, bent } = ride; object.updateMatrixWorld(true);
    if (out()) {
      if (on('behind')) { outside.look(outside.yaw - Math.PI, 0); back_ = true; } else if (back_) { back_ = false; outside.look(outside.yaw, 0); }
      const { drive, t: { car } } = ride, { eye, aim } = outside.update(swayed, { x: car.x, y: drive.y, z: car.z, yaw: car.yaw, speed: drive.speed }, (x, z) => floorAt(x, z, drive.y + 0.7), way);
      camera.position.set(eye.x, eye.y, eye.z); camera.lookAt(aim.x, aim.y, aim.z); turned.yaw = outside.yaw; return;
    }
    camera.position.copy(ride.own ? SEAT : BESIDE_.eye).lerp(BENT, bent).applyMatrix4(object.matrixWorld);
    camera.quaternion.copy(object.quaternion).multiply(faced.setFromEuler(aimed.set(turned.pitch * (1 - bent) - 0.2 * bent + feel.pitch, Math.PI + (on('behind') ? Math.PI : turned.yaw * (1 - bent)) + feel.yaw, feel.roll)));
  };
  /** The time since the last look, and how much of the way between two spots is clear of walls. Trunks are too thin to matter. */
  let swayed = 0, back_ = false; const bare = { get solids() { return world.solids; }, heightAt: () => -Infinity, trunksNear: () => [] };
  const way = (a: Vec, b: Vec) => { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, L = Math.hypot(x, y, z) || 1, hit = cast(a, { x: x / L, y: y / L, z: z / L }, L + 0.4, bare); return hit ? Math.max(0, hit.distance - 0.4) / L : 1; };
  /** In the seat, or behind the truck. */
  const swapView = () => { if (!ride || ride.wiring || down) return; outer = !outer; outside.reset(); ride.turned.yaw = ride.turned.pitch = 0; ride.shown = Math.max(ride.shown, 5); easing = EASE; };
  /** On a controller the one button goes round them all: the seat, close behind, further back. */
  const nextView = () => { if (outer && ride && !ride.wiring && outside.back < 11) { outside.back = 13; return; } if (outer) outside.back = 8; swapView(); };
  const settle = (dt: number) => {
    if (easing === EASE) { begun.p.copy(was_.p); begun.q.copy(was_.q); }
    if (easing > 0) { easing = Math.max(0, easing - dt); const t = 1 - easing / EASE, k = t * t * (3 - 2 * t); camera.position.lerpVectors(begun.p, camera.position, k); camera.quaternion.slerpQuaternions(begun.q, faced.copy(camera.quaternion), k); }
    was_.p.copy(camera.position); was_.q.copy(camera.quaternion);
  };
  /** A bag you dropped, at your feet. */
  const inDoor = (p: Built) => [player, friend.walker, ...horde.all.filter((k) => k.here && k.mind.state !== 'dead').map((k) => k.walker)].some((w) => overIt(p, w.x, w.z, 0.3) && Math.abs(w.y - p.y) < 1.5);
  const doorBuilt = (): Chore | null => {
    if (ride || carry || fly || down || asleep || !built!.all.length) return null;
    camera.getWorldDirection(ahead); const eye = { x: player.x, y: player.eyeY, z: player.z }, p = built!.door(eye, ahead), broken = p && mends(p) ? p : built!.on || corpse() ? null : built!.worn(eye, ahead), need = broken && mends(broken);
    if (broken && need && !built!.on) { // the wheel goes between the door and mending it
      const it = NAMES[broken.kind].toLowerCase(), new_ = broken.kind === 'door' && broken.gone, takes = listed(need), hammer = pack.count('hammer') > 0, enough = enough_(need, stockOf([pack])), does = new_ ? 'hang a new door' : `mend the ${it}`, list: Choice[] = [];
      if (p) list.push({ say: `${p.open ? 'shut' : 'open'} the door`, act: () => (p.open && inDoor(p) ? 'Something is in the doorway' : (built!.swing(p), sounds.latch(p.open), '')) });
      if (hammer && enough) list.push({ say: `${does} (${takes})`, act: () => { hammering(() => { if (!built!.all.includes(broken) || (new_ && inDoor(broken)) || !payFrom([pack], need)) return; built!.mend(broken); say2(new_ ? 'The door is back up' : 'Mended'); }); return ''; } });
      const lacks = hammer && enough ? '' : hammer ? `It takes ${takes} to ${does}` : `You need a hammer to ${does}`; return oneOf({ key: `kit ${broken.x.toFixed(1)},${broken.z.toFixed(1)},${broken.y.toFixed(1)}`, list, none: lacks, also: lacks && `. ${lacks}` });
    }
    return p && { hint: `${keyFor('search')} to ${p.open ? 'shut' : 'open'} the door`, act: () => { if (p.open && inDoor(p)) return say2('Something is in the doorway'); built!.swing(p); sounds.latch(p.open); } };
  };
  const bagBy = (): Chore | null => {
    const b = ride || carry || fly || down || asleep ? null : bags.find((k) => !k.spare && Math.hypot(k.x - player.x, k.z - player.z) < 1.6 && Math.abs(k.y - player.y) < 1.4);
    return b ? { hint: `${keyFor('search')} to pick up ${theirBags.has(b) ? `${NAME}'s bag` : 'your bag'}`, at: { x: b.x, y: b.y + 0.3, z: b.z }, act: () => { b.stacks = b.stacks.map((s) => ({ ...s, n: pack.add(s) })).filter((s) => s.n > 0); sounds.scuff(); if (b.stacks.length) return say2('Your pack is full. The rest is still in the bag'); bags.splice(bags.indexOf(b), 1); bagsDrawn.show(bags); say2(theirBags.has(b) ? `You have ${NAME}'s things` : 'You have your things back'); } } : null;
  };
  /** What you dropped, or had no room for: only when you look at it, so it never gets in the way of anything else. With a full pack you can leave something for it. */
  const dropping = createDropping({
    bags, pack, me: () => player, eye: eye_, ahead: ahead_, clear: (t) => (cast(eye_(), ahead_(), t, world)?.distance ?? Infinity) > t - 0.14, held: () => arms.id, theirs: (b) => (theirBags.has(b) ? NAME : null), key: keyFor,
    lies: (x, z) => {
      if (inWater(x, z) > 0.5 || truckTops.topAt(x, z, player.y + 2) > -Infinity) return null; const y = Math.max(floorAt(x, z, player.y + 1.05), mine_ground.topAt(x, z, player.y + 1.05)), from = { x: player.x, y: player.y + 1.2, z: player.z }, d = { x: x - from.x, y: y + 0.12 - from.y, z: z - from.z }, L = Math.hypot(d.x, d.y, d.z);
      return (cast(from, { x: d.x / L, y: d.y / L, z: d.z / L }, L, world)?.distance ?? Infinity) > L - 0.1 ? { x, y, z } : null;
    },
    changed: () => { arms.keep(); bagsDrawn.show(bags); }, sound: ({ id }) => (['gun', 'handgun', 'tool', 'melee', 'part', 'food'].includes(ITEMS[id].kind) || id === 'scrap' || id === 'can' ? sounds.clank(0.22) : sounds.scuff()),
  });
  const lyingHere = (): Chore | null => {
    if (ride || carry || fly || down || asleep || sat || built!.on) return null; const d = dropping.here();
    return !d ? null : 'list' in d ? oneOf({ ...d, also: '. Your pack is full' }) : { hint: d.hint, ...(d.act ? { act: () => { const said = d.act!(); if (said) say2(said); } } : {}) };
  };
  /** The same for what your pack had no room for, in a place you went through or on one of the dead. */
  const over_ = new WeakSet<object>(), leftHere = (): Chore | null => {
    if (ride || carry || fly || down || asleep || sat || built!.on) return null; const one = corpse(), s = one ? null : spot();
    const o = one ? (over_.has(one) && one.holds ? dropping.left('on them', one.holds, (rest) => horde.left(one, rest)) : null) : s && looked.has(called(s)) ? dropping.left(called(s), looked.get(called(s))!, (rest) => { looked.set(called(s), rest); unlid(s); }) : null;
    return o && oneOf({ ...o, also: '. Your pack is full' });
  };
  /** Out of your hand, onto the ground in front of you. */
  const dropHeld = (): string => {
    if (carry) { setDown(); return ''; } if (ride || down || asleep || fly || fitting || sat || using.now || built!.on || mover.on || player.climbing !== null) return ''; if (arms.reloading !== null) return 'Not while you reload';
    const id = arms.id; return id === 'pistol' ? `The pistol stays with you. ${keyFor('pack')} to drop something else` : dropping.held(id);
  };
  /** Why nothing can be dropped out of your pack right now. */
  const noDrop = (): string | null => (ride ? 'Get out of the truck first' : down || asleep || fly || fitting ? 'Not now' : null);
  /** Picked in your pack to be dropped. What stands on the ground by itself is put down where you see it stand. */
  const dropOne = (s: Stack, n: number): string => { const no = noDrop(); if (no) return no; return canPutDown(s.id) ? useOne(s) : dropping.drop(s, n); };
  /** The truck, or the animal over your shoulder. These are done at once, and come before anything else there. */
  const handy = (): Chore | null => { if (fitting) return { hint: '' }; if (sat) return resting(); if (stayed && (!ride || ride.drive.still) && gateBy(HERE, player.x, player.z, LEAVES + 12)) { const g = stayed; return { hint: `${keyFor('search')} to go on to ${TOWNS[g.to].name}`, now: true, act: () => askEdge(g) }; } const mine = bagBy() ?? lyingHere() ?? doorBuilt() ?? toRead(true); if (mine) return mine; const t = atHand(); if (t && (t.list.length || t.none)) return oneOf(t); const rest = leftHere(); if (rest) return rest; if (ride) { const k = keyFor; if (!ride.wiring && ride.own && ride.own.strain > STUCK) return { hint: `Stuck. ${k('search')} to rock it free`, act: () => { if (ride!.own!.free()) { easing = EASE; carSounds.thud(3); } else say2('It will not move'); } }; return { hint: '' }; } return carry ? { hint: `${keyFor('search')} to set the ${NATURE[carry.kind].name} down`, act: setDown } : down || asleep || fly || corpse() || spot() ? null : gassing() ?? plumbing(); };
  /** Down on a chair, a couch or the edge of a bed, and up again. */
  const sitDown = (at: Seat | null) => { if (!at || sat) return; const theirs = together?.theirs()?.more.sit; if (theirs && Math.hypot(theirs.x - at.x, theirs.z - at.z) < 0.45) return say2(`${NAME} sits there`); sat = at; easing = EASE; stance.mode = 'stand'; player.yaw = at.yaw; player.pitch = -0.08; sounds.scuff(); };
  /** The second of you lies there until the clock says what the night did (`life/night.ts`). The hours in between are hours slept. `from`: the hours when your eyes closed. `wait`: for how long yet (s). `cut`: something woke you both. */
  let dozing: { from: number; wait: number; cut: boolean } | null = null; /** No word came: this long both lie awake before they try again (s). */ let awake_ = 0;
  /** You lie in a bed and wait for the other player. `two`: there is one. */
  let abed_ = false; const two = () => !!together?.room.peer, theyLie = () => two() && !!together!.theirs()?.more.bed;
  const lieDown = (on: Seat | null) => { if (!on || sat) return; sat = on; abed_ = true; easing = EASE; stance.mode = 'stand'; player.yaw = on.yaw; player.pitch = 0.2; sounds.scuff(); };
  const getUp = () => { if (!sat) return; sat = null; abed_ = false; easing = EASE; sounds.scuff(); };
  /** The parked cars whose key you have turned. */
  const tried_ = new Set<Litter>();
  const seatHere = (): { say: string; act: () => string; /** It is yours. */ mine?: Placed } | null => {
    if (built!.on || carry || line) return null; const mine = pointedAt(placed_.filter((p) => furn(p.id).does === 'seat'), eye_(), ahead_(), 2.4), clear_ = mine && (cast(eye_(), ahead_(), mine.t, world)?.distance ?? Infinity) > mine.t - 0.14 ? mine.p : null;
    if (clear_) return { say: 'sit down', act: () => { sitDown(seatOn(clear_, player)); return ''; }, mine: clear_ };
    const parked = carBy(player); if (parked?.spot === 'glovebox' && !picked.has(carKey(parked.vehicle, 'doors'))) return { say: 'get in', act: () => { sitDown(behindWheel(parked.vehicle, valley.heightAt, SAT_EYE)); return tried_.has(parked.vehicle) ? '' : (tried_.add(parked.vehicle), 'Dead. This one will never run again'); } };
    const room = spotBy(rooms, player, 1.1, (b) => b.what !== 'bed' && seatHigh(b) !== null); return room && { say: 'sit down', act: () => { sitDown(seatIn(room.inside, room.block, player)); return ''; } };
  };
  /** What a bed is good for by day. */
  const savesAs = () => (together ? 'make this your bed' : 'save here');
  /** On the edge of the bed you stand at. */
  const bedSeat = (): Seat | null => { const b = cotBy(placed_, player), room = b ? null : spotBy(rooms, player, 1.1, (q) => q.what === 'bed'); return b ? seatOn(b, player) : room ? seatIn(room.inside, room.block, player) : null; };
  const bedside = (): (() => void) | null => { const at = bedSeat(); return at && (() => sitDown(bedSeat())); };
  /** What there is to do while you sit: nothing, for an hour. */
  const resting = (): Chore => {
    if (abed_) return { hint: asleep ? '' : raid.on ? 'Walk to get up' : tooNear() ? `${cannotRest(tooNear()!)}. Walk to get up` : bedSays({ me: true, them: theyLie(), name: NAME, key: '', safe: '' }) }; if (two()) return { hint: 'Walk to get up' }; // an hour in a chair would be an hour for the other one too
    const up = 'Walk to get up'; if (asleep) return { hint: '' }; if (raid.on) return { hint: up };
    const no_ = tooBy([{ at: player, shut: false }]); if (no_) return { hint: `${no_ === 'dead' ? 'The dead are' : `A ${no_} is`} too close to rest. ${up}` };
    return { hint: `${keyFor('search')} to rest for an hour. ${up}`, now: true, act: () => { asleep = 1.8; hour_ = true; $('sleep').classList.add('on'); } };
  };
  /** The other one's computer thinks for the dead and the animals. */
  const second_ = () => !!together?.room.peer && !together.room.first;
  /** You hit one of the animals. */
  const wounded = (a: Animal, n: number, from: Pt, where: HitWhere = 'body') => {
    const was = a.state !== 'dead', dead = herds.strike(a, n, from, where); hitAt_.set(a, performance.now()); if (second_()) together!.beast(herds.animals.indexOf(a), n, from, false, where);
    if (a.kind === 'deer' && was && !dead) { tracked_ = performance.now(); if (where === 'body') say2(settings.ways.blood === 'on' && !taught_ ? 'It runs off hurt. Go to where you hit it and crouch: the next spot of blood catches the light' : 'It runs off hurt'); taught_ = true; }
  };
  /** When you last were at the trail of a hurt deer, and those you have found at the end of theirs. Until then your companion keeps behind you and leaves it alone. */
  let tracked_ = -Infinity, taught_ = false, fades_ = 0; const ends_ = new WeakSet<Animal>(), tracking = () => performance.now() - tracked_ < 30000;
  const follows = (dt: number, here: boolean) => {
    for (const s of herds.spilled) trail.add({ ...s, h: land.clock.hours }); if ((fades_ += dt) > 5) { fades_ = 0; trail.fade(land.clock.hours); }
    trail.update(dt, player, here && !ride && !fly && !low_() && (player.crouched > 0.5 || player.prone > 0.5), settings.ways.blood === 'on'); if (!here || !trail.size) return;
    const by = trail.near(player, 10), its = by && herds.animals[by.i]; if (its?.bleeds && !its.taken && !ends_.has(its)) { if (its.state === 'dead' && Math.hypot(its.x - player.x, its.z - player.z) < 4) { ends_.add(its); tracked_ = -Infinity; } else tracked_ = performance.now(); }
  };
  /** The other one is busy with a knife right here. */
  const theyCut = (at: Pt) => { const s = together?.theirs()?.s; return s?.use?.what === 'cut' && Math.hypot(s.x - at.x, s.z - at.z) < 2.2; };
  /** A dead animal at your feet: one you shot, or one you set down. */
  const downed = (): Offer | null => {
    const lies_ = herds.lame(player, 2.1); if (lies_) return { key: 'lame', none: 'You need a knife to finish the deer', list: canCut(pack) ? [{ say: 'finish the deer with your knife', now: true, act: () => carveUp(() => { if (lies_.state !== 'lame') return; wounded(lies_, 999, player, 'finish'); ends_.add(lies_); tracked_ = -Infinity; }, HURT.finish) }] : [] };
    const shot = herds.fallen(player, 1.9), l = shot ? null : laid.find((q) => Math.hypot(q.x - player.x, q.z - player.z) < 1.7 && Math.abs(q.y - player.y) < 1.2), g: Game | null = shot ?? l ?? null;
    if (!g) return null;
    const { name } = NATURE[g.kind], { kind, size, buck } = g, away = () => { if (shot) { herds.take(shot); if (second_()) together!.beast(herds.animals.indexOf(shot), 0, player, true); } else { laid.splice(laid.indexOf(l!), 1); showLaid(); } }, there = shot ?? l!, late = () => (second_() && theyCut(there)) || (shot ? shot.taken || shot.state !== 'dead' : !laid.includes(l!)); // the other one was quicker, or began at the same moment and was here first
    if (theyCut(there) && using.now?.what !== 'cut') return { key: `downed ${kind}`, none: `${NAME} is at the ${name}`, list: [] };
    return { key: `downed ${kind}`, none: `You need a knife to butcher the ${name}`, list: [
      ...(canCut(pack) ? [{ say: `butcher the ${name}`, now: true, act: () => { return carveUp(() => { if (late()) return say2(`${NAME} was quicker`); const got = butcher(g, pack, atFeet); did('hunt'); lived('game', { what: name }); away(); sounds.cut(); say2(got); }, cutSecs(g.kind, bladeIn(pack))); } }] : []),
      ...(heavy(kind) ? [] : [{ say: kind === 'rabbit' ? 'hang the rabbit on your pack' : `pick up the ${name}`, act: () => { if (kind === 'rabbit' && !pack.room('hare')) return 'Four is all that hangs on your pack'; if (kind === 'rabbit' && late()) return `${NAME} was quicker`; away(); shoulder({ kind, size, buck }); return kind === 'rabbit' ? 'It hangs off the side of your pack. Skin it at a fire or a table' : ''; } }]),
    ] };
  };
  /** What else there is to do where you stand. Without `act` it only tells you why not. */
  type Chore = { hint: string; act?: () => void; with?: 'board'; /** No looking about first: it takes its own time. */ now?: boolean; /** What the hand does for it: else the words say. */ how?: Deed; /** It takes this long (s), if not as long as the hand does. */ long?: number; /** Where your hand takes hold of it. Else it goes to what you look at. */ at?: Vec };
  let chore_: Chore | null = null, home: Stood | null = saved && !saved.unslept ? saved.home : null, asleep = 0, /** Only an hour in a chair, not the night. */ hour_ = false;
  const lit = new Map<Camp, number>();
  /** Your own bedrolls, and the trees and bushes that have nothing more for now. */
  const rolls: Roll[] = [...(saved?.rolls ?? [])], rollsDrawn = createBedrolls((r) => (r.bag ? ownBag(camps.copy('bedroll')) : camps.copy('bedroll')), floorAt), /** Where you slept, the last one first. */ wakes_: Wake[] = saved?.wakes?.length ? [...saved.wakes] : home ? [{ x: home.x, y: home.y ?? floorAt(home.x, home.z), z: home.z, yaw: home.yaw, on: 'bed' }] : [], tentsDrawn = createTents((w) => camps.copy(w)), rainDrawn = createRainBarrels(() => camps.copy('rain_barrel')), snaresDrawn = createSnares(() => animals.carcass({ kind: 'rabbit', size: 0.95, buck: false })), racksDrawn = createDryRacks({ rack: () => camps.copy('drying_rack'), things }), picked = new Map<string, number>(Object.entries(saved?.picked ?? {})), soft = undergrowth(land.data, worldOf(tier, ROOM !== null).shrubDensity, (kind, variant) => land.data.plantModels[kind * VARIANTS + variant].height);
  picked.set(PUT, 1e9);
  if (!picked.has('tool:crowbar')) { picked.set('tool:crowbar', 1e9); if (prys && saved && looked.get(called(prys))?.length === 0) looked.set(called(prys), [{ id: 'crowbar', n: 1 }]); } // a save from before there was one
  for (const it of CLUTTER.items) if (isCar(it.kind)) for (const part of CAR) if (picked.has(carKey(it, part))) town.gone(it, part);
  /** The door of the bent locker is off. */
  const pried = () => { if (engine_) town.gone(engine_, 'engine'); }; if (picked.has(PRIED)) pried();
  scene.add(tentsDrawn.object, rainDrawn.object, racksDrawn.object, snaresDrawn.object); for (const r of rolls) r.y = floorAt(r.x, r.z, r.y + 0.5);
  rollsDrawn.show(rolls); scene.add(rollsDrawn.object);
  /** Your own campfires, and the cans round your bedrolls. */
  let burning_: { x: number; z: number }[] = []; /** Is there a fire burning beside you? */ const warmBy = () => burning_.some((f) => Math.hypot(f.x - player.x, f.z - player.z) < CAMP_BODY.near); const fires: Fire[] = [...(saved?.fires ?? [])], camping = createCamping(land.lamp, () => camps.copy('campfire'), camps.flames, floorAt), trips = new Trips(), ground_ = () => ({ floorAt: (x: number, z: number) => floorAt(x, z, player.y + 0.5), wet: (x: number, z: number) => valley.waterDepthAt(x, z) > 0.02 && floorAt(x, z, player.y + 0.5) <= valley.heightAt(x, z), blocked: (x: number, z: number, r: number) => push(x, z, r, player.y) !== null || valley.trunksNear(x, z, r).length > 0 });
  /** No grass grows up through it. */
  const scorch = (f: Fire, on = true) => land.wear({ x0: f.x - 1.3, x1: f.x + 1.3, z0: f.z - 1.3, z1: f.z + 1.3, inside: (x, z) => Math.hypot(x - f.x, z - f.z) < 1.3, bushes: (x, z) => Math.hypot(x - f.x, z - f.z) < 1.25, gravel: false }, on);
  for (const f of fires) f.y = floorAt(f.x, f.z, f.y + 0.5);
  fires.forEach((f) => scorch(f)); camping.show(fires, rolls); scene.add(camping.object);
  /** What is over the fires here, the recipes you know, and how many kitchens you looked through since the last card. */
  const dishes: Dish[] = saved?.dishes ?? [], recipes_ = new Set<MealId>(recipesOf(saved?.recipes)); let bare_ = 0;
  const cooking = createCooking({ copy: (what) => camps.copy(what)!, things: camps.things, sizzle: sounds.sizzle }), pan = createPan($('pan')), prepDrawn = createPrepView(camps.things, (w) => camps.copy(w)); scene.add(cooking.object, prepDrawn.object);
  // the workbenches: what hangs on their boards, what they keep up, and the ring of each camp and home
  for (const k of Object.keys(RING) as (keyof typeof RING)[]) { const v = stored<Partial<typeof RING>>(RINGS, {})[k], [least, most] = RING_ROWS[k]; if (typeof v === 'number' && v >= least && v <= most) RING[k] = v; }
  const benchDrawn = createBenchView(new Map([...camps.things, ...PEGS.flatMap((id): [ItemId, Object3D][] => { const b = (blades_ as Partial<Record<ItemId, { object: Object3D }>>)[id]; return b ? [[id, b.object.children[0].children[0].children.find((o) => o.getObjectByProperty('isMesh', true)) ?? b.object]] : []; })])), /** The ones that make a home: those in town only once somebody opened them. */ benches = () => placed_.filter((p) => p.more && p.more.due >= 0); scene.add(benchDrawn.object);
  const homes_ = createKeeper({ houses: PLOTS.map((q) => q.p), fires, benches, pieces: () => built!.mine(), turns: () => built!.turns, ways, hours: () => land.clock.hours }); let seats_: SeatSpot[] = [], fireMade = -Infinity, rings_: Ring[] = [], ringed_ = 0, tab_: Tab | 'craft' = 'craft';
  /** The rings and the boards, as they are now. */
  const ringed = () => { rings_ = homes_.rings(); camping.rings(rings_); const at = new Map(benches().length ? homes_.homes().map((h) => [h.bench, h.left] as const) : []); benchDrawn.show(placed_.filter((p) => p.more), (p) => boardsFor(at.get(p) ?? 0)); };
  const homeOf = (b: Placed): Kept_ | null => homes_.homes().find((h) => h.bench === b) ?? null;
  /** The crafting table or workbench you stand at. */
  const craftsAt = () => placed_.find((p) => furn(p.id).does === 'craft' && Math.hypot(p.x - player.x, p.z - player.z) < 2.4) ?? null;
  /** What that table can take from: its own places, every box in the same camp that lets you, and your pack. */
  const reach_ = (): Pack => { const at = craftsAt(); if (!at) return pack; const camp = campAround(at, rings_), in_ = holding().filter((b) => (b as unknown as Placed) !== at && !b.shut && inRing(b, camp)); return new Reach(pack, [...(at.pack && !at.shut ? [at.pack] : []), ...in_.map((b) => b.pack)], [at, ...benches().filter((p) => p !== at && inRing(p, camp))].flatMap((p) => p.more?.tools ?? [])); }, myPack = (): Pack => pack;
  /** The fire under it, and until when it burns; null if it is gone. */
  const heat = (d: { x: number; z: number }): { until: number; on: Fire | Placed | Camp } | null => { const near = (f: { x: number; z: number }) => Math.hypot(f.x - d.x, f.z - d.z) < 0.6, f = [...fires, ...stoves()].find(near); if (f) return { until: f.until, on: f }; const c = CAMPS.find(near); return c ? { until: lit.get(c) ?? 0, on: c } : null; };
  /** What kind of fire that is, and where its foot is. */
  const underOf = (f: Fire | Placed | Camp): Under => ('id' in f ? { kind: f.id === 'stove' ? 'stove' : 'barrel', x: f.x, y: f.y, z: f.z, yaw: f.yaw } : 'parts' in f ? { kind: f.parts.some((p) => p.what === 'cooking_tripod') ? 'tripod' : 'camp', x: f.x, y: valley.heightAt(f.x, f.z), z: f.z, yaw: f.yaw } : { kind: f.grate ? 'ring' : 'bare', x: f.x, y: f.y, z: f.z, yaw: (f.x * 7 + f.z * 3) % 6 });
  const fireOf = (d: Dish): Under => { const f = heat(d)?.on; return f ? underOf(f) : { kind: 'ring', x: d.x, y: d.y, z: d.z, yaw: 0 }; };
  if (saved && !saved.kitted) for (const f of fires) f.grate = true; // they all had one
  for (const d of dishes) { const f = fireOf(d); d.x = f.x; d.z = f.z; if (d.slot === undefined || !ironsFor(f.kind, DISHES[d.id].where).includes(d.slot)) d.slot = (freeOn(dishes, f, f.kind, DISHES[d.id].where)[0] ?? 0); } // from a save of before there were places
  const FLAMES_ = { bare: 0.5, ring: 0.5, camp: 0.5, tripod: 0.6, barrel: 0.62, stove: 1 };
  const dished = () => { cooking.show(dishes, fireOf, fires.filter((f) => f.grate).map(underOf)); camps.low(dishes.map((d) => ({ x: d.x, z: d.z, tall: d.slot === HOOK ? 0.72 : FLAMES_[fireOf(d).kind] }))); }, hot = (d: Dish) => (heat(d)?.until ?? 0) > land.clock.hours; dished();
  /** Whatever you put down yourself: carried off whole, and put down again where you like (`camp/moving.ts`). */
  const wholeModel = (id: Whole): { object: Object3D; own?: Mesh } => {
    const f = furnOf(id); if (!f) return { object: id === 'sleepbag' ? ownBag(camps.copy('bedroll')) : camps.copy(id === 'whole_box' ? 'storage_chest' : id === 'bedroll' ? 'bedroll' : 'campfire') };
    if (f === 'snare') return { object: snareModel() }; if (f === 'tent') return { object: tentModel((w) => camps.copy(w)) }; if (f === 'rain_barrel' || f === 'drying_rack') return { object: camps.copy(f) }; if (f === 'planter_box') return { object: garden.empty() };
    const { y0, y1 } = furn(f), own = furnMesh(f, wornNow_, shapes_), object = new Group().add(own); own.position.y = (y0 + y1) / 2; if (f === 'prep' || f === 'craft_table') object.add(camps.copy(f === 'prep' ? 'table_rustic' : 'workbench_metal')); if (f === 'wood_box') object.add(camps.copy('storage_chest')); return { object, own };
  };
  const mover = createMoving({
    things: placed_, boxes, fires, rolls, pack, me: () => player, eye: eye_, ahead: ahead_, clear: (t) => (cast(eye_(), ahead_(), t, world)?.distance ?? Infinity) > t - 0.14, hours: () => land.clock.hours, around, ground: ground_, indoors: (p) => !!insideAt(p.x, p.z),
    food: (p) => dishesAt(dishes, p).length > 0, lying: () => bags, busy: (p) => theirWork()?.at === p, old: isOld(insides), model: wholeModel, key: (k) => (k === 'turn' ? (hands.pad ? keyFor('swap') : 'Wheel') : keyFor(k)), scuff: () => sounds.scuff(),
    stand: (p) => built!.putThere(p), gone: (p) => { built!.takeAway(p); if (opened === p) opened = 'house'; }, boxed: (b) => { reboxed(); route.forget(b.x, b.z, 1.5); if (opened === b) opened = 'house'; }, camped: (f, out) => { if (f) scorch(f, !out); rollsDrawn.show(rolls); camping.show(fires, rolls); dished(); },
    homeless: (r) => { const was = !!home && !!rollBy([r], { ...home, y: r.y }); if (was) home = wakesNow()[0] ?? null; return was; },
  }); scene.add(mover.object);
  /** They cook while the fire burns. Whatever stood on a fire that is gone comes back to you. */
  const dishing = (dt: number) => {
    for (const d of [...dishes]) {
      const f = heat(d); if (!f) { dishes.splice(dishes.indexOf(d), 1); dished(); const all = offIt(d) ?? [...d.used, ...ironOf(d)]; if (all.length) say2(`The fire is gone. You took back what was on it${take(all) ? '' : FULL_}`); continue; }
      if (!hot(d)) continue; const was = stageAt(d.id, d.secs), now = (cook(d, dt), stageAt(d.id, d.secs)), far = Math.hypot(d.x - player.x, d.z - player.z);
      if (settings.ways.bar === 'on' && was !== now && far < 30 && !down) { if (now === 'done') { sounds.clank(0.35 * (1 - far / 30)); say2(isWater(d) ? 'The water has boiled. Fill your bottles' : `${DISHES[d.id].name}: done. Take it off the fire`); } else if (now === 'charred') say2(`${DISHES[d.id].name}: it is burning`); }
    }
    cooking.update(dt, player, hot);
  };
  let snap_ = 0;
  /** Your flashlight, and whether you have been told about it since you started. */
  const torch = new Torch(); let toldLight = false, gap_ = 9;
  /** The light of a shot has the beam for a blink, and then the flashlight has it back. */
  /** There is an empty shell in the pump or the rifle, and how long until it is out (s). */ let spent = false, flies = 0;
  let flashed = 1; const flash = new Flash(), ofShot = new Color(FLASH.color), ofBeam = new Color(BEAM.color);
  const shine = (dt: number) => {
    const b = land.beam, now = flash.update(dt) * flashed, shot = now > 0 && !ride;
    pointed(dt); b.color.copy(shot ? ofShot : ofBeam); b.penumbra = shot ? FLASH.soft : BEAM.soft;
    if (!shot) return;
    camera.getWorldDirection(ahead); gun.muzzle(b.position).addScaledVector(ahead, 0.12); b.target.position.copy(b.position).addScaledVector(ahead, 10);
    b.intensity = Math.max(now, b.intensity); b.angle = FLASH.wide; b.distance = FLASH.far;
  };
  const pointed = (dt: number) => {
    const b = land.beam, own = ride?.own ? { t: ride.t, lit: lights.lit(ride.engine, isNight(land.clock.hour)), stopping } : null, of = (t: Truck) => (filming() ? null : t === own?.t ? own : t === towed?.t ? towed : null), dim = Math.min(1, 2.7 / renderer.toneMappingExposure);
    trucks.forEach((t, i) => { const l = of(t); truckViews[i].view.glow(l?.lit ? 4 * dim : 0, l ? tailAt(l.lit, l.stopping) * dim * 2 : 0); });
    const r = ride && of(ride.t)?.lit ? ride.t : !ride && !torch.on && towed && of(towed.t)?.lit && Math.hypot(towed.t.car.x - player.x, towed.t.car.z - player.z) < HEAD.far ? towed.t : null;
    if (r) { // the truck has the beam: yours, or theirs while your own light is off
      const o = truckViews[trucks.indexOf(r)].view.object; o.updateMatrixWorld(); b.position.set(NOSE.x, NOSE.y, NOSE.z).applyMatrix4(o.matrixWorld); b.target.position.set(NOSE.x, NOSE.y - 10 * HEAD.dip, NOSE.z + 10).applyMatrix4(o.matrixWorld);
      ahead.copy(b.target.position).sub(b.position).normalize(); const gap = cast(b.position, ahead, GLARE + 1, world)?.distance ?? GLARE + 1; gap_ += (gap - gap_) * Math.min(1, dt * 9);
      b.angle = HEAD.wide; b.distance = HEAD.far; b.intensity = headAt(gap_); return;
    }
    const free = !filming() && !ride && !down && !asleep && !fly && !fitting;
    camera.getWorldDirection(ahead); const wall = torch.on && free ? cast(camera.position, ahead, GLARE + 1, world)?.distance ?? GLARE + 1 : 0, gap = wall && (horde.hit(camera.position, ahead, wall)?.distance ?? wall);
    b.intensity = torch.update(dt, camera.position, ahead, gap, free);
    gap_ += (gap - gap_) * Math.min(1, dt * 9); b.angle = wideFor(gap_); b.distance = BEAM.far;
    if (b.intensity) { const { at, way } = torch; b.position.set(at.x, at.y, at.z); b.target.position.set(at.x + way.x * 10, at.y + way.y * 10, at.z + way.z * 10); }
    if (torch.on) toldLight = true; else if (!toldLight && free && isNight(land.clock.hour) && !hint.textContent) { toldLight = true; say2(`${keyFor('light')} for your flashlight`); }
  };
  /** A big fire at night is seen from far: now and then one of the dead that wander out there comes to look. */
  let look_ = DRAWS.every as number; const drawn = (dt: number, now: number) => {
    if ((!playing() && !live.on) || !isNight(land.clock.hour) || (look_ -= dt) > 0) return; look_ = DRAWS.every;
    for (const f of fires) if (bigFire(f, now)) for (const k of horde.all) if (k.here && k.mind.state === 'wander' && Math.hypot(k.walker.x - f.x, k.walker.z - f.z) < DRAWS.far && Math.random() < DRAWS.each) k.mind.hold(f);
  };
  /** Fires burn, light what is near, and are heard; and somebody walks into a string. */
  /** Where a barrel stands: at the edge of a roof, under the open sky, or where no rain gets in. */
  const standsAt = (p: Vec): Stands => (shelter({ x: p.x, y: p.y + 0.4, z: p.z }) ? 'inside' : PLOTS.some((q) => Math.hypot(q.p[0].x - p.x, q.p[0].z - p.z) < 60 && sdPolygon(p, q.p) < 1.3) || built!.all.some((q) => isRoof(q.kind) && q.y > p.y + 1 && Math.hypot(q.x - p.x, q.z - p.z) < 3.1) ? 'eaves' : 'open');
  /** It rains into the barrels. With a friend it does so in the game of whoever opened the town. */
  let rained_ = land.clock.hours; const raining = () => { const now = land.clock.hours, gone = now - rained_; rained_ = now; if (gone <= 0 || (together && !together.room.first)) return; for (const b of placed_) { if (b.trap && snares(b.trap, gone, oddsAt(b, rabbits_))) snaresDrawn.show(placed_); if (b.dry) dries(b, gone, { fire: fireAt(b), rain: land.weather.falls > 0 && standsAt(b) !== 'inside' }); if (land.weather.falls && b.id === 'rain_barrel') fills(b, runsIn(gone, land.weather.falls, standsAt(b))); if (b.wax !== undefined && !b.off) b.wax -= gone; } for (const b of placed_.filter((p) => p.wax !== undefined && p.wax <= 0)) { built!.takeAway(b); if (Math.hypot(b.x - player.x, b.z - player.z) < 8) say2('The candle has burned down'); } };
  /** A fire burns beside it. */
  const fireAt = (p: Pt) => burning_.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < DRYING.near);
  const campingOut = (dt: number) => {
    const now = land.clock.hours, coals_ = fires.filter((f) => stateOf(f, now) === 'coals').map((f) => ({ x: f.x, y: f.y - 0.5, z: f.z, out: 0.12 })), burning = [...fires.filter((f) => burns(f, now)), ...stoves().filter((f) => burns(f, now)).map((f) => (f.id === 'barrel' ? { x: f.x, y: f.y + 0.4, z: f.z } : { x: f.x + Math.sin(f.yaw) * 0.6, y: f.y + 0.4, z: f.z + Math.cos(f.yaw) * 0.6, out: 0.65 })), ...[...lit.keys()].map((c) => ({ x: c.x, y: valley.heightAt(c.x, c.z), z: c.z }))];
    burning_ = burning; cooking.see(renderer.toneMappingExposure); camping.see(renderer.toneMappingExposure, !isNight(land.clock.hour)); camping.update(dt, now, [...burning, ...coals_, ...workLight(), ...streetLights()], player); running(dt); drawn(dt, now); camps.see(renderer.toneMappingExposure); for (const b of beacons) b.see(renderer.toneMappingExposure); if (!playing() && !live.on) return; dishing(dt); if ((ringed_ -= dt) <= 0) { ringed_ = 0.5; ringed(); seats_ = seatsNow(); tentsDrawn.show(placed_); tentsDrawn.update(player); rainDrawn.show(placed_); rainDrawn.update(player); racksDrawn.show(placed_); racksDrawn.update(player); snaresDrawn.show(placed_); snaresDrawn.update(player); sitesDrawn.update(player); garden.own(placed_); raining(); } camping.seats(seats_, seats_.length ? seatSeen(seats_, eye_(), ahead_()) : null); benchDrawn.update(player); prepDrawn.show({ prep: placed_.filter((p) => p.id === 'prep'), craft: placed_.filter((p) => p.id === 'craft_table') }); { const j = atTable(); atWork_ = j && { id: j.id, n: j.n }; prepDrawn.update(dt, player, j ?? theirWork()); } { const d = dishes.length ? dishes.reduce((a, b) => (Math.hypot(a.x - player.x, a.z - player.z) <= Math.hypot(b.x - player.x, b.z - player.z) ? a : b)) : null; const far = d ? Math.hypot(d.x - player.x, d.z - player.z) : 99, wants = d && !using.now && (far < 3.5 || (far < 14 && hot(d) && !['raw', 'nearly'].includes(stageAt(d.id, d.secs)))); pan.show(settings.ways.bar === 'on' && wants && !down && !asleep && !live.on ? d : null, !!d && hot(d)); }
    if ((snap_ -= dt) <= 0) { snap_ = 0.06 + Math.random() * 0.35; const d = Math.min(...burning.map((f) => Math.hypot(f.x - player.x, f.z - player.z))); if (d < 14) sounds.crackle(0.35 * (1 - d / 14) ** 2); }
    if (rolls.some((r) => r.cans)) for (const k of horde.all) { if (!k.here || k.mind.state === 'dead') continue; const r = trips.step(k, k.walker, rolls), d = Math.hypot(k.walker.x - player.x, k.walker.z - player.z); if (r) { camping.rattle(r); if (d < 60) { sounds.rattle(0.9 * (1 - d / 60)); if (!down && !asleep) say2('The cans rattle'); } } }
  };
  /** Making something for camp, from the pack page. What came of it, in words. */
  const ready_ = () => (ride || down || fly || fitting || carry ? 'Not now. Stand on open ground first' : null);
  const fireSpot = () => { const g = ground_(); return spotFor(player, fires, rolls, { ...g, blocked: (x, z, r) => g.blocked(x, z, r) || !!insideAt(x, z) }); };
  /** Do you have the pan or the pot it takes here? */
  const hasIron = (kind: Under['kind'], id: MealId): boolean => { const it = ironFor(kind, id); return !it || pack.count(it) > 0; };
  /** Puts it on, in a pan or a pot of yours if it takes one here. */
  const onIron = (at: Under, id: MealId, n: number, slot?: number, extras: readonly Extra[] = []): Dish | null => { const it = ironFor(at.kind, id); if (!hasIron(at.kind, id)) return null; const d = putOn(at, id, n, pack, slot, extras); if (d && it) { pack.take(it); d.iron = true; } return d; };
  const makeFire = () => { if (!has(pack, FIRE_NEEDS)) return `A campfire takes ${soFar(pack, FIRE_NEEDS)}`; const no = ready_() ?? (insideAt(player.x, player.z) ? 'Not in or against a house' : null); if (no) return no; const at = fireSpot(); if (typeof at === 'string') return at; pay(pack, FIRE_NEEDS); fireMade = performance.now(); ringed_ = 0; scorch(kindle(fires, at, land.clock.hours)); camping.show(fires, rolls); sounds.scuff(); return `A campfire burns ${facing({ ...at, yaw: 0 }, player, 9) === null ? 'beside' : 'in front of'} you. As far as the ring on the ground goes, this is your camp. Feed it branches or logs`; };
  const makeCans = () => { if (!has(pack, CANS_NEED)) return `Cans on a string take ${soFar(pack, CANS_NEED)}`; const no = ready_(); if (no) return no; const r = rollBy(rolls, player, 3); if (!r) return 'Stand at a bedroll you have laid out'; const why = strung(r, ground_()); if (why) return why; pay(pack, CANS_NEED); r.cans = true; camping.show(fires, rolls); sounds.rattle(0.35); return 'Cans hang all round your bedroll now'; };

  /** What you are looking through in the menu: a box, or the cupboards of a house of yours. */
  let opened: Box | 'house' | 'mate' | null = null;
  const openUp = (what: Box | 'house') => { opened = what; const own = what !== 'house' && (what as unknown as Placed).more; if (own && own.due < 0) { own.due = 0; ringed_ = 0; } if (what === 'house') sounds.scuff(); else if ('id' in what && what.id !== 'wood_box') sounds.latch(true); else { sounds.lid(); boxesDrawn.open(what); } menu.want('stash', '#stash .cell:not(.empty)'); pause(); };
  const makeRoll = () => { if (!canMake(pack)) return `A bedroll takes ${makings(pack)}`; if (!make(pack)) return 'Your pack is full'; sounds.scuff(); return `Made a bedroll. ${keyFor('make')} lays it out`; };
  const plant_ = (p: Pt) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`, bareNow = (p: Pt) => (picked.get(plant_(p)) ?? 0) > land.clock.hours;
  /** What this wood and fiber is for: the campfire first, then a bedroll, then nothing in particular. */
  const forWhat = () => (!done_.has('fire') ? (has(pack, FIRE_NEEDS) ? `. Enough for a campfire: ${keyFor('craft')}` : `. Campfire: ${soFar(pack, FIRE_NEEDS)}`) : done_.has('bedroll') || homes.size ? '' : has(pack, POLES) ? `. Enough for the tent: ${keyFor('craft')}` : `. Tent: ${soFar(pack, POLES)}`);
  /** Rocks as they lie in the woods, and what you gather stones from: a rock you look down at, or the gravel by the water. */
  const rocks = undergrowth(land.data, 1, undefined, ROCKS), gravel = (p: Pt) => `gravel:${Math.round(p.x / 3)},${Math.round(p.z / 3)}`;
  const stony = (): Chore | null => {
    if (player.pitch > -0.3 || !pack.room('stones')) return null; const now = land.clock.hours, key = keyFor('search'), n = pack.count('hammer') ? CHIPPED : CHIPS;
    const rock = valley.trunksNear(player.x, player.z, 1.4).find((t) => t.top < Infinity && !bareNow(t) && facing(player, t, 5) !== null && rocks.all(t.x, t.z, 0.05).length); const big = rockBy(1.4), swing = !big ? '' : arms.id === 'pickaxe' ? `${keyFor('fire')} to break stones off it` : pack.count('pickaxe') ? `${keyFor('melee')} for your pickaxe` : ''; if (!rock && swing) return { hint: swing, act: () => say2('The loose ones are gone. It takes the pickaxe') };
    if (rock) return { hint: `${key} to gather stones${swing && `. ${swing}`}`, act: () => rubble(n, plant_(rock), 2 * GROWS) };
    const p = { x: player.x - Math.sin(player.yaw) * 0.9, z: player.z - Math.cos(player.yaw) * 0.9 }, b = valley.biomeAt(p.x, p.z); if (Math.max(b.shore, b.beach) < 0.45 || inWater(p.x, p.z) > 0.05 || (picked.get(gravel(p)) ?? 0) > now) return null;
    return { hint: `${key} to pick up stones`, act: () => rubble(PEBBLES, gravel(p), GROWS) };
  };
  const rubble = (n: number, key: string, back: number) => { const got = n - pack.add({ id: 'stones', n }); if (!got) return say2('Your pack is full'); picked.set(key, land.clock.hours + back); noise('pick'); sounds.scuff(); say2(`Took: ${told({ id: 'stones', n: got })}`); };
  const gather = (id: 'branch' | 'fiber', n: number, from: Pt) => { const got = n - pack.add({ id, n }); if (!got) return say2('Your pack is full'); picked.set(plant_(from), land.clock.hours + GROWS); sounds.scuff(); const sap = id === 'branch' && axeIn(pack) && runny(from) && !pack.add({ id: 'sap', n: 1 }); say2(`Took: ${told({ id, n: got })}${sap ? ' and some tree sap' : ''}${forWhat()}`); };
  /** About every third tree has sap running where you cut it. Always the same ones. */
  const runny = (p: Pt) => Math.abs(Math.round(p.x * 7 + p.z * 13)) % 3 === 0;
  /** Handfuls of berries off a bush. The bush has its fiber still. */
  const berries = createBerries((x, z, r) => soft.all(x, z, r), (key) => (picked.get(key) ?? 0) > land.clock.hours); scene.add(berries.object);
  /** Wild food: on stumps, logs and dead trees, under alders and spruces, and at the edge of still water. */
  const hosts_ = undergrowth(land.data, 1, (kind, variant) => land.data.plantModels[kind * VARIANTS + variant].height, new Set(HOSTS.map((k) => PLANT_KINDS.indexOf(k)))), still_ = (x: number, z: number) => { const { mapGrid: m, kind, flow } = land.data.water, c = Math.round((x / land.data.size + 0.5) * (m - 1)) + m * Math.round((z / land.data.size + 0.5) * (m - 1)); return kind[c] === undefined ? 0 : calmWater(kind[c], Math.hypot(flow[2 * c], flow[2 * c + 1])) / 255; };
  /** And out of the ground by itself, wherever that is ground: what the spot is like, or null on streets, slabs and lots and where a house stands. */
  const trees_ = undergrowth(land.data, 1, undefined, new Set((['pine', 'spruce', 'birch', 'alder', 'willow'] as const).map((k) => PLANT_KINDS.indexOf(k)))), ways_ = [...(LAND.roads ?? []), ...(LAND.mapped ?? [])] as NonNullable<typeof LAND.roads>, walks_ = (LAND.walks ?? []).map((w) => ({ ...w, name: '', kind: 'paved' as const }));
  const laid_ = [...(LAND.walks ?? []).filter((w) => w.solid).map((w) => w.points), ...(LAND.lots ?? []), ...(LAND.tar ?? []), ...(GROUNDS.paint?.tar ?? []), ...(GROUNDS.paint?.slabs ?? []), ...PLOTS.map((q) => q.p)].map((p) => ({ p, x0: Math.min(...p.map((q) => q.x)) - 1, x1: Math.max(...p.map((q) => q.x)) + 1, z0: Math.min(...p.map((q) => q.z)) - 1, z1: Math.max(...p.map((q) => q.z)) + 1 }));
  const lieAt = (x: number, z: number): Lie | null => {
    const at = { x, z }; if (valley.waterDepthAt(x, z) > 0 || GROUNDS.bare.some((a) => !a.grass && x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1 && (!a.inside || a.inside(x, z))) || laid_.some((a) => x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1 && sdPolygon(at, a.p) < 0.6) || (walks_.length && streetAt(at, walks_).d < 0.4)) return null;
    const way = ways_.length ? streetAt(at, ways_) : null; if (way && way.d < 0.4) return null;
    const near = trees_.all(x, z, EDGE), none = (a: number) => !trees_.all(x + Math.cos(a) * EDGE, z + Math.sin(a) * EDGE, SHADE).length;
    return { shade: near.some((t) => Math.hypot(t.x - x, t.z - z) < SHADE), woods: near.length > 1, open: [0, 1, 2, 3].some((k) => none((k * Math.PI) / 2)), way: way?.d ?? Infinity, trail: way?.road.kind === 'track', rocky: valley.biomeAt(x, z).rock > 0.3 || rocks.all(x, z, 2.5).length > 0 };
  };
  const upBy = patches(lieAt, (x, z) => valley.heightAt(x, z));
  const wildNear = (x: number, z: number): Growing[] => {
    const at = { x, z }, ground = (a: number, b: number) => valley.heightAt(a, b), out = cattails(at, WILD_SEEN, (a, b) => valley.waterDepthAt(a, b), still_, ground);
    for (const h of hosts_.all(x, z, WILD_SEEN)) { if (picked.has(treeKey(h))) continue; const trunk = h.kind === 'stump' || h.kind === 'log' ? 0.2 : valley.trunksNear(h.x, h.z, 0.3)[0]?.r ?? 0.2, g = growsBy({ ...h, r: trunk }, ground); if (g && valley.waterDepthAt(g.x, g.z) <= 0 && !insideAt(g.x, g.z)) out.push(g); }
    for (const g of upBy(at, WILD_SEEN)) if (!push(g.x, g.z, 0.2, g.y) && !insideAt(g.x, g.z) && floorAt(g.x, g.z, g.y + 0.5) < g.y + 0.06) out.push(g); // not where something was put since
    return out;
  };
  const wild = createWild(wildNear, (g) => (picked.get(wildKey(g)) ?? 0) > land.clock.hours, garden.cousins); scene.add(wild.object);
  const forage = (g: Growing) => { const w = WILD[g.what], [first, ...more] = picksOf(g.what, Math.random()), got = w.n - pack.add(first); if (!got) return say2('Your pack is full'); const all = take(more), with_ = more.map((s) => `, ${told(s)}`).join(''); picked.set(wildKey(g), land.clock.hours + w.back); wild.show(player); noise(g.what === 'cattail' ? 'water' : 'pick'); say2(g.what === 'baneberry' ? `Picked: ${told({ id: w.id, n: got })}. A black dot on every one. Do not eat these` : `Picked: ${told({ id: w.id, n: got })}${with_}${all ? '' : FULL_}${keepsText(w.id) && `. ${keepsText(w.id)}`}`); };
  /** Bait you laid out, how much of it is left, and how long each of the dead has been at it. */
  const baits: (Lies & { left: number })[] = (saved?.baits ?? []).map((b) => ({ ...b, yaw: b.x * 7, color: '' })), at_bait = new Map<object, number>(), baitDrawn = createLying(() => { const o = things.get('bait')!.clone(); o.scale.setScalar(0.17); return o; }); scene.add(baitDrawn.object); baitDrawn.show(baits);
  const layBait = (): string => { const at = { x: player.x - Math.sin(player.yaw) * 0.9, z: player.z - Math.cos(player.yaw) * 0.9 }; if (within({ x: player.x, y: player.y + 0.5, z: player.z })) return 'Not in here. Lay it down outside'; if (!pack.take('bait')) return ''; baits.push({ ...at, y: floorAt(at.x, at.z, player.y + 0.4) + 0.06, yaw: at.x * 7, color: '', left: SERVES }); if (baits.length > LUMPS) baits.shift(); baitDrawn.show(baits); sounds.scuff(); return 'The bait is out. Now get away from it'; };
  const baiting = (dt: number) => {
    if (led_ || !baits.length) { if (at_bait.size) at_bait.clear(); return; }
    for (const k of horde.all) { if (!k.here || k.mind.state === 'dead' || !k.mind.feeds) { at_bait.delete(k); continue; } const b = baits.find((q) => Math.hypot(q.x - k.walker.x, q.z - k.walker.z) < 1.5); if (!b) continue; const t = (at_bait.get(k) ?? 0) + dt; at_bait.set(k, t); if (t < EATS) continue; at_bait.delete(k); b.left--; const w = k.head; horde.hurt({ one: k, head: false }, 500, you, { at: { x: w.x, y: w.y, z: w.z }, d: { x: 0, y: -1, z: 0 }, push: 0.2 }); if (b.left <= 0) { baits.splice(baits.indexOf(b), 1); baitDrawn.show(baits); } }
  };
  const pluck = (b: Pt) => { const got = HANDFULS - pack.add({ id: 'berries', n: HANDFULS }); if (!got) return say2('Your pack is full'); picked.set(berryKey(b), land.clock.hours + 2 * GROWS); berries.show(player); noise('pick'); did('berries'); say2(`Picked: ${told({ id: 'berries', n: got })}`); };
  /** Trees you cut down: the stumps, what is coming down or lying there, and how often you have hit one. */
  const felling = createFelling(), stumps: { x: number; y: number; z: number; r: number }[] = [], downed_: Down[] = [], cuts = new Map<string, number>(); scene.add(felling.object);
  /** The ones on their way back: `k` is how big they are again. In a save from before, they start now. */
  const regrowing = new Map<string, Pt & { k: number }>();
  for (const t of felled(picked.keys())) {
    const key = treeKey(t), full = picked.get(key)!; if (!t.clear && full <= land.clock.hours) { picked.delete(key); continue; }
    const got = land.fell(t.x, t.z, t.clear ? 0 : STUB, false); if (!got || t.clear) continue; if (full >= 1e9) picked.set(key, land.clock.hours + REGROWS);
    regrowing.set(key, { x: t.x, z: t.z, k: 0 }); stumps.push({ x: t.x, y: valley.heightAt(t.x, t.z), z: t.z, r: got.r });
  }
  felling.stumps(stumps);
  const noStump = (t: Pt) => { const i = stumps.findIndex((s) => Math.hypot(s.x - t.x, s.z - t.z) < 0.1); if (i >= 0) stumps.splice(i, 1); };
  /** Nothing comes up through your floor, your fire or your truck, or right where you stand. */
  const inTheWay = (t: Pt) => { const near = (all: readonly Pt[], far: number) => all.some((p) => Math.hypot(p.x - t.x, p.z - t.z) < far); return near(built!.all, 2.6) || near(placed_, 1.6) || near(boxes, 1.4) || near(rolls, 1.8) || near(fires, 2.4) || near(trucks.map((q) => q.car), 3.2) || near([player, friend.walker], 1.2) || (!!power.g && near([power.g], 1.6)); };
  /** A stump before you. What it turns into is for you to find out. */
  const stumpHere = (): string | null => {
    for (const t of regrowing.values()) if (!t.k && Math.hypot(t.x - player.x, t.z - player.z) < 1.9 && facing(player, t, 4, 0.75) !== null) return 'A stump. An axe digs it out';
    return null;
  };
  /** Once an hour, all of them grow a little. */
  const regrow = () => {
    const now = land.clock.hours; let shown = false;
    for (const [key, t] of regrowing) {
      const k = grownTo((picked.get(key) ?? 0) - now); if (Math.abs(k - t.k) < 1e-3) continue;
      if (t.k === 0 && inTheWay(t)) { picked.set(key, now + REGROWS - SHOWS + 6); continue; } // it waits until there is room
      if (t.k === 0) { noStump(t); shown = true; } t.k = k; land.grow(t.x, t.z, k, STUB); if (k >= 1) { regrowing.delete(key); picked.delete(key); }
    }
    if (shown) felling.stumps(stumps);
  };
  /** How far over one ends up that falls this way (rad): the ground is not level. */
  const flatTo = (t: Pt & { y: number }, dir: Pt, high: number) => { const far = high * 0.7; return Math.PI / 2 - Math.atan2(valley.heightAt(t.x + dir.x * far, t.z + dir.z * far) - t.y - STUB * 0.5, far); };
  /** The ones you left lying lie there still. */
  for (const t of saved?.trunks ?? []) { if (t.size && land.fell(t.x, t.z, STUB, false)) land.grow(t.x, t.z, t.size, STUB); const got = land.fell(t.x, t.z, STUB, true); if (!got?.object) continue; const y = valley.heightAt(t.x, t.z), dir = { x: Math.sin(t.way), z: Math.cos(t.way) }, d: Down = { x: t.x, y, z: t.z, r: got.r, dir, high: got.height, t: FALLS + 1, flat: flatTo({ ...t, y }, dir, got.height), logs: t.logs, branches: t.branches, size: t.size ?? 1, object: got.object, landed: true }; felling.lay(d); downed_.push(d); stumps.push({ x: t.x, y, z: t.z, r: got.r }); } if (downed_.length) { felling.update(downed_); felling.stumps(stumps); }
  const takeDown = (d: Down) => { felling.clear(d); downed_.splice(downed_.indexOf(d), 1); if (picked.get(stumpKey(d)) !== undefined) return; picked.set(treeKey(d), land.clock.hours + REGROWS); regrowing.set(treeKey(d), { x: d.x, z: d.z, k: 0 }); };
  /** The hatchet lands in a tree, or in a stump you left. False with neither in front of you. */
  /** Is there a tree before you to swing at? */
  const atWood = () => { const at = { x: camera.position.x, z: camera.position.z, yaw: player.yaw }; return valley.trunksNear(at.x, at.z, 1.5).some((k) => facing(at, k, 4, 0.75) !== null); };
  const hew = (): boolean => {
    const axe = arms.id; if (!isAxe(axe)) return false;
    const at = { x: camera.position.x, z: camera.position.z, yaw: player.yaw }, t = valley.trunksNear(at.x, at.z, 1.5).filter((k) => facing(at, k, 4, 0.75) !== null && (k.top === Infinity || picked.has(treeKey(k)))).sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - a.r - Math.hypot(b.x - at.x, b.z - at.z) + b.r)[0]; if (!t) return false;
    const stump = t.top !== Infinity, key = stump ? stumpKey(t) : treeKey(t), n = (cuts.get(key) ?? 0) + 1, need = stump ? digs(axe) : chops(t.r, axe); cuts.set(key, n); sounds.crack(0.35 + 0.1 * Math.random()); feel.kick(0.012, -0.02);
    if (n < need) return true;
    cuts.delete(key);
    if (stump) { picked.set(key, 1e9); picked.set(treeKey(t), 1e9); regrowing.delete(treeKey(t)); land.fell(t.x, t.z, 0, false); stumps.splice(stumps.findIndex((s) => Math.hypot(s.x - t.x, s.z - t.z) < 0.1), 1); felling.stumps(stumps); pack.add({ id: 'branch', n: 1 }); say2('The stump is out'); return true; }
    if (topple(t, at, 1, axe)) did('tree'); return true;
  };
  /** What is left in the rocks you have begun on. */
  const rocksLeft = new Map<string, number>(), rockBy = (near = 1.5) => valley.trunksNear(player.x, player.z, near).find((t) => t.top < Infinity && (picked.get(rockKey(t)) ?? 0) <= land.clock.hours && facing(player, t, 5) !== null && rocks.all(t.x, t.z, 0.05).length) ?? null;
  /** The pickaxe lands on a rock. False with none in front of you. */
  const quarry = (): boolean => {
    if (arms.id !== 'pickaxe') return false; const rock = rockBy(); if (!rock) return false; const key = rockKey(rock), { got, within } = chip(rocksLeft.get(key) ?? stonesIn(rock.r), pack.room('stones'));
    sounds.knock(); feel.kick(0.014, -0.02); if (!got) { say2('Your pack is full'); return true; }
    pack.add({ id: 'stones', n: got }); rocksLeft.set(key, within); sounds.scuff(); say2(within ? `Took: ${told({ id: 'stones', n: got })}` : 'There is nothing more in this rock'); if (!within) { rocksLeft.delete(key); const back = land.clock.hours + 2 * GROWS; picked.set(key, back); picked.set(plant_(rock), back); } return true;
  };
  /** One more blow with what is in your hand. */
  const wears = () => { const id = arms.id; if (isGun(id) || arms.off || !wearOut(pack, id)) return; arms.keep(); sounds.crack(0.6); say2(`Your ${ITEMS[id].name.toLowerCase()} broke`); };
  /** A tree goes, away from whoever cut it. */
  const topple = (t: Pt & { r: number }, at: Pt, loud = 1, axe: AxeId = 'hatchet'): Down | null => {
    const y = valley.heightAt(t.x, t.z), got = land.fell(t.x, t.z, STUB, true), size = regrowing.get(treeKey(t))?.k ?? 1; if (!got) return null; regrowing.delete(treeKey(t)); picked.delete(treeKey(t));
    const L = Math.hypot(t.x - at.x, t.z - at.z) || 1, dir = { x: (t.x - at.x) / L, z: (t.z - at.z) / L }, flat = flatTo({ x: t.x, y, z: t.z }, dir, got.height);
    while (downed_.length >= LYING) takeDown(downed_[0]);
    const d: Down = { x: t.x, y, z: t.z, r: t.r, dir, high: got.height, t: 0, flat, ...((w) => ({ ...w, logs: shareOf(w.logs, axe) }))(woodIn(t.r, got.height, size)), size, object: got.object!, landed: false }; felling.lay(d); downed_.push(d); felling.update(downed_);
    stumps.push({ x: t.x, y, z: t.z, r: t.r }); felling.stumps(stumps); if (loud > 0.02) { sounds.crack(loud); setTimeout(() => sounds.crack(0.7 * loud), 420); } return d;
  };
  /** The one lying next to you, also from behind its stump, where you stood to cut it. */
  const trunkBy = () => downed_.find((d) => d.landed && under(d, d.dir, Math.min(d.high, 22), player, 1.7, -1.6) && Math.abs(player.y - valley.heightAt(player.x, player.z)) < 1.2) ?? null;
  const cutUp = (d: Down) => {
    const logs = d.logs - pack.add({ id: 'log', n: d.logs }), more = d.branches ? d.branches - pack.add({ id: 'branch', n: d.branches }) : 0; d.logs -= logs; d.branches -= more; sounds.crack(0.5);
    if (!logs && !more) return say2('Your pack is full'); if (!d.logs) takeDown(d);
    say2(`Took: ${[...(logs ? [{ id: 'log' as const, n: logs }] : []), ...(more ? [{ id: 'branch' as const, n: more }] : [])].map(told).join(', ')}${d.logs ? `. ${d.logs} more here` : ''}`);
  };
  const toppling = (dt: number) => {
    if (!downed_.length) return;
    for (const d of downed_) {
      d.t += dt; if (d.landed || d.t < FALLS) continue; d.landed = true; const far = Math.hypot(d.x - player.x, d.z - player.z); if (!theirs_.has(d)) moment('tree'); if (far < 60) { sounds.pound(1); sounds.crack(0.8); shake(0.7, 0.5, 260); feel.kick(0.02, 0); }
      if (!afar.has(d)) for (const one of horde.all) if (one.here && one.mind.state !== 'dead' && under(d, d.dir, d.high * 0.8, one.walker)) { const w = one.head; horde.hurt({ one, head: false }, 500, you, { at: { x: w.x, y: w.y, z: w.z }, d: { x: d.dir.x * 0.3, y: -1, z: d.dir.z * 0.3 }, push: 3 }); }
    }
    felling.update(downed_);
  };
  /** The other one took it, or it came down in their game: then it is so here too. False if there is no such thing. */
  const afar = new WeakSet<Down>(), carParts = new Map(CLUTTER.items.filter((it) => isCar(it.kind)).flatMap((it) => CAR.map((part) => [carKey(it, part), { it, part }] as const)));
  const goneToo = (key: string, v: readonly number[]): boolean | void => {
    const blood = trail.hear(key, v); if (blood !== null) return blood;
    const until = v[0], kind = key.split(':')[0], loudAt = (p: Pt) => (settledIn() ? Math.max(0, 1 - Math.hypot(p.x - player.x, p.z - player.z) / 60) ** 2 : 0), lies = (p: Pt) => downed_.find((d) => Math.hypot(d.x - p.x, d.z - p.z) < 0.15), t = trunkOf(key);
    if (t) {
      let d = lies(t) ?? null; if (!d) { const k = valley.trunksNear(t.x, t.z, 0.3)[0]; d = k ? topple(k, { x: k.x - Math.sin(until), z: k.z - Math.cos(until) }, loudAt(t)) : null; if (!d) return false; theirs_.add(d); afar.add(d); if (!settledIn()) { d.t = FALLS + 1; d.landed = true; } }
      d.logs = v[1] ?? 0; d.branches = v[2] ?? 0; return;
    }
    if (kind === 'tree') {
      const p = felled([key])[0], d = p && lies(p); if (!p) return false; if (d) { felling.clear(d); downed_.splice(downed_.indexOf(d), 1); }
      else if (!picked.has(key)) { const got = land.fell(p.x, p.z, STUB, false); if (!got) return false; stumps.push({ x: p.x, y: valley.heightAt(p.x, p.z), z: p.z, r: got.r }); felling.stumps(stumps); }
      picked.set(key, until); if (until < 1e9 && !regrowing.has(key)) regrowing.set(key, { x: p.x, z: p.z, k: 0 }); return;
    }
    if (kind === 'stump') { const own = `tree:${key.slice(6)}`, p = felled([own])[0]; if (!p) return false; land.fell(p.x, p.z, 0, false); noStump(p); felling.stumps(stumps); regrowing.delete(own); picked.set(key, until); return; }
    if (kind === 'strip') { const p = props_.find((q) => q.key === key); if (!p) return false; if (prying?.p === p) { using.stop(); prying = null; } const loud = loudAt(p); if (loud > 0.05) sounds.crack(0.5 * loud); vanish(p); return; }
    const c = carParts.get(key); if (c) { if (prying?.p.it === c.it) { using.stop(); prying = null; } picked.set(key, until); town.gone(c.it, c.part); return; }
    if (picked.size > 5000) return false; picked.set(key, until); if (key === 'gas:first') power.can = null; else if (key === TAKEN || key === BROKEN) { if (key === BROKEN && axeOn) sounds.glass(0.8 * Math.max(0, 1 - Math.hypot(axeOn.x - player.x, axeOn.z - player.z) / 45) ** 2); memorial.show(caseNow(picked)); } else if (key === PRIED) pried(); else if (kind === 'tank') grillsDrawn.show(player); else if (kind === 'berry') berries.show(player); else if (kind === 'wild') wild.show(player);
  };
  const hours2 = (n: number) => Math.round(n * 100) / 100, takes = together ? new Same<number[]>(() => [...[...picked].map(([k, n]): Took => [k, [hours2(n)]]), ...downed_.map((d): Took => [trunkKey(d), [hours2(Math.atan2(d.dir.x, d.dir.z)), d.logs, d.branches]]), ...trail.rows()], (k) => { const spot_ = trail.get(k); if (spot_) return spot_; const n = picked.get(k); return n === undefined ? undefined : [hours2(n)]; }, goneToo, equal) : null;
  /** What stands about is the same for both: what you build, furniture, storage boxes, bedrolls, fires, planters and the generator. */
  let raised_: [string, Row][] = [], kitAt = -1; const coming: { key: string; f: Found | null }[] = [], carNews: { key: string; f: CarNews | null }[] = [], stands = together ? new Same<Row>(() => { if (built!.turns !== kitAt) { kitAt = built!.turns; raised_ = [...piecesOf({ pieces: built!.mine(), worn: built!.town() })]; } return [...raised_, ...restOf({ things: placed_, boxes, rolls, fires, beds, gen: power.g, laid, bags, baits, dishes, camps: [...lit].map(([c, until]) => [CAMPS.indexOf(c), until] as const), plans: built!.plans, sites }), ...trucks.flatMap((t, i) => [...carRows(i, t)])]; }, () => undefined, (key, row) => { if (aboutCar(key)) { const f = row && carFound(key, row); if (row && !f) return false; carNews.push({ key, f }); return; } const f = row && rowFor(key, row); if (row && !f) return false; coming.push({ key, f }); }, equal, null) : null;
  const sharing = together ? new Stores(restOf({ things: placed_, boxes, rolls: [], fires: [], beds: [], gen: null })) : null, /** What is in a box or a tab, by the name both of you know it by. */ storeAt = (key: string): Pack | null => { for (const b of boxes) if (namesOf.box(b) === key) return b.pack; for (const p of placed_) { if (p.pack && namesOf.thing(p) === key) return p.pack; if (p.more) for (const t of ['upkeep', 'tools', 'small'] as const) if (namesOf.tab(p, t) === key) return p.more[t] ?? null; } return null; };
  // what stood in town all along, once per game
  if (!saved?.furnished && (!together || together.room.first)) for (const t of [...foundThings(insides), ...(HERE === 'concrete' ? emptyOnes((x, z) => !push(x, z, 0.4) && !insideAt(x, z) && valley.waterDepthAt(x, z) <= 0).map((b) => thingOf('empty_barrel', { ...b, y: floorAt(b.x, b.z) })) : [])]) built!.putThere(t);
  const standsToo = () => {
    const all = coming.splice(0), of = (kind: string) => all.filter((k) => k.key.startsWith(`${kind}:`)), loudAt = (p: Pt) => (settledIn() ? Math.max(0, 1 - Math.hypot(p.x - player.x, p.z - player.z) / 45) ** 2 : 0), once = new Set<string>();
    const kit = of('kit').map(({ key, f }) => ({ key, to: f?.is === 'piece' ? f.p : null })), town_ = of('town').map(({ key, f }) => ({ key: key.slice(5), to: f?.is === 'town' ? f.v : null }));
    if (kit.length || town_.length) for (const { p, did } of built!.heard(kit, town_)) {
      if (did === 'up') theirNoise = HAMMER; const loud = loudAt(p); if (loud < 0.02 || once.has(did)) continue; once.add(did); // one sound for a whole row of them
      if (did === 'up' || did === 'changed') sounds.nail(loud); else if (did === 'hit') sounds.pound(0.9 * loud); else if (did === 'down') sounds.crack(0.6 * loud); else if (did === 'broke') { if (p.kind === 'window' || p.kind === 'wide') sounds.glass(0.8 * loud); else sounds.crack(loud); } else if (loud > 0.2) sounds.latch(p.open);
    }
    const things_ = of('thing').map(({ key, f }) => ({ key, to: f?.is === 'thing' ? f.t : null })); if (things_.length) { const { gone, come } = built!.home.heard(things_, namesOf.thing, together!.room.first); if (gone.some((p) => p === opened)) opened = 'house'; if (come.some((p) => loudAt(p) > 0.2)) sounds.scuff(); }
    /** Out of a list, into it, or what is there already is as they say. */
    const list = <T,>(kind: string, now: T[], name: (v: T) => string, of_: (f: Found) => T | null, most: number, same: (v: T, to: T) => void, left?: (v: T) => void, fresh?: (v: T) => void) => { const news = of(kind); for (const { key, f } of news) { const i = now.findIndex((v) => name(v) === key), to = f && of_(f); if (!to) { if (i >= 0) { const [v] = now.splice(i, 1); left?.(v); } } else if (i >= 0) same(now[i], to); else if (now.length < most) { now.push(to); fresh?.(to); } } return news.length > 0; };
    if (list('box', boxes, namesOf.box, (f) => (f.is === 'box' ? f.b : null), 64, (b, to) => { if (!together!.room.first) b.pack.stacks.splice(0, Infinity, ...to.pack.stacks); b.label = to.label; if (to.shut) b.shut = true; else delete b.shut; }, (b) => { if (opened === b) opened = 'house'; route.forget(b.x, b.z, 1.5); }, (b) => route.forget(b.x, b.z, 1.5))) reboxed();
    const camp_ = [list('roll', rolls, namesOf.roll, (f) => (f.is === 'roll' ? f.r : null), 64, (r, to) => { if (to.cans) r.cans = true; else delete r.cans; }, (r) => { if (home && rollBy([r], { ...home, y: r.y })) home = null; }), list('fire', fires, namesOf.fire, (f) => (f.is === 'fire' ? f.f : null), 24, (f, to) => { f.until = to.until; if (to.grate) f.grate = true; else delete f.grate; }, (f) => scorch(f, false), (f) => scorch(f))]; if (camp_.some(Boolean)) { rollsDrawn.show(rolls); camping.show(fires, rolls); dished(); }
    if (list('game', laid, namesOf.game, (f) => (f.is === 'game' ? f.l : null), 60, () => {})) showLaid();
    if (list('bag', bags, namesOf.bag, (f) => (f.is === 'bag' ? f.b : null), 60, (b, to) => { b.stacks = to.stacks; }, undefined, (b) => theirBags.add(b))) bagsDrawn.show(bags);
    if (list('site', sites, namesOf.site, (f) => (f.is === 'site' ? f.s : null), MOST_SITES, merged)) sited();
    if (list('bait', baits, namesOf.bait, (f) => (f.is === 'bait' ? { ...f.b, yaw: f.b.x * 7, color: '' } : null), LUMPS * 2, (b, to) => { b.left = to.left; })) baitDrawn.show(baits);
    const plans_ = of('plan').map(({ key, f }) => ({ key: key.slice(5), to: f?.is === 'plan' ? f.p : null })); if (plans_.length) built!.drawn(plans_);
    for (const { key, f } of of('camp')) { const c = CAMPS[Number(key.slice(5))]; if (!c) continue; if (f?.is === 'camp') lit.set(c, f.until); else lit.delete(c); camps.burn(c, lit.has(c)); }
    let pans = list('dish', dishes, namesOf.dish, (f) => (f.is === 'dish' ? f.d : null), 48, simmered); if (camp_.some(Boolean) || things_.length) for (const d of [...dishes]) if (!heat(d)) { dishes.splice(dishes.indexOf(d), 1); pans = true; } // whoever took the fire away has what was on it
    if (pans) dished();
    for (const { f } of of('bed')) if (f?.is === 'bed' && beds[f.i]) bedAs(beds[f.i], f);
    const g = all.find((k) => k.key === 'gen')?.f; if (g?.is === 'gen') { power.g = fuelled(power.g, g.g); reboxed(); }
    const tabs_ = of('tab'); if (tabs_.length && together!.room.first) for (const p of placed_) if (p.more && p.more.due < 0) { const n = tabs_.find((k) => k.key === namesOf.tab(p, 'upkeep'))?.f; if (n?.is === 'tab' && n.due >= 0) p.more.due = 0; }
    if (tabs_.length && !together!.room.first) for (const p of placed_) if (p.more) for (const t of ['upkeep', 'tools', 'small'] as const) { const n = tabs_.find((k) => k.key === namesOf.tab(p, t))?.f, k = p.more![t]; if (n?.is !== 'tab' || !k) continue; k.stacks.splice(0, Infinity, ...n.stacks); if (t === 'upkeep') p.more!.due = n.due; }
    if (things_.length || tabs_.length) { ringed_ = 0; if (things_.length) reboxed(); }
    if (opened && !playing()) stash_.show();
    let moved = false; for (const { key, f } of carNews.splice(0)) {
      const was = trucks.map((t) => ({ ...t.opened })), i = carTold(trucks, key, f); if (i === null) continue; const t = trucks[i], { view, bed } = truckViews[i];
      if (f?.is === 'car') { moved = true; if (towed?.t === t) towed.fresh = true; else if (!(ride?.own && ride.t === t)) { route.forget(t.car.x, t.car.z, 5); Object.assign(t.car, t.rest); route.forget(t.car.x, t.car.z, 5); view.place(t.car, sits(t.car, floorAt)); if (ride?.t === t) ride.drive = follower(t); } const flip = PANELS.find((p) => was[i][p] !== t.opened[p]); if (flip && settledIn() && Math.hypot(t.car.x - player.x, t.car.z - player.z) < 25) sounds.latch(t.opened[flip]); }
      else if (key.startsWith('load:')) bed.show(t.car.bed); else view.rig(t.car);
    }
    if (moved) restand();
  };
  /** Your line in the water, and where you have had fish lately. */
  let line: Line | null = null, cast_ = 0, /** How long nothing has bitten. */ dull_ = 0; const rodView = createFishing(things.get('fish')!.clone()), caught: Caught[] = []; scene.add(rodView.object);
  const inWater = (x: number, z: number) => (deckAt(x, z, player.y + 2) === -Infinity ? valley.waterDepthAt(x, z) : 0);
  const takeIn = () => { line = null; rodView.away(); };
  const castOut = () => { const at = castAt(player, inWater); if (!at) return say2('Not deep enough here'); line = new Line(at, land.clock.hour, tired(caught, at, land.clock.hours)); cast_ = dull_ = 0; sounds.swing(); };
  const pullIn = () => {
    const l = line; if (!l) return; takeIn(); if (!l.pull()) { sounds.scuff(); return say2('You take the line in'); }
    noise('water'); rodView.caught(); caught.push({ ...l.at, hours: land.clock.hours }); if (caught.length > 40) caught.shift(); did('fish'); moment('fish'); lived('fish');
    if (pack.add({ id: 'fish', n: 1 })) return say2('Your pack is full. It swims off'); say2('Caught a rainbow trout. Cook it at a fire');
  };
  const fishing = (dt: number) => {
    if (line && (playing() || live.on)) { cast_ += dt; const now = cast_ > 0.8 ? line.update(dt) : null; if (dull_ < 75 && (dull_ += dt) >= 75) moment('nobite'); if (now) dull_ = 0; if (now === 'gone') moment('gotaway'); if (now === 'bite') { sounds.gulp(); feel.kick(0.006, 0); } else if (now === 'gone') say2('It got away. Wait for the next one'); }
    rodView.update(dt, camera, line && !filming() ? { x: line.at.x, y: valley.waterLevelAt(line.at.x, line.at.z), z: line.at.z } : null, Math.min(1, cast_ / 0.8), line?.bite != null);
  };
  /** The sink, the bathtub and the toilet. What is left in the pipes and in the tank is there once: the name of it is kept with what you picked. */
  const plumbing = (): Chore | null => {
    const hit = spotBy(rooms, player, 1.05, (b) => (b.what === 'toilet' || b.what === 'counter' || b.what === 'tub' || b.what === 'fridge') && modelFor(b) !== null); if (!hit) return null;
    const { block: b, inside: s } = hit, at = s.at(b.x0, b.d0), key = `pipe:${at.x.toFixed(1)},${at.z.toFixed(1)},${s.floor.toFixed(0)}`, dry = picked.has(key), list: Choice[] = [];
    const fill = (from: string, m: 'tank' | 'tap') => ({ say: `fill a bottle ${from}`, act: () => { if (!pack.room('river') || !pack.take('bottle')) return 'Your pack is full'; pack.add({ id: 'river', n: 1 }); picked.set(key, 1e9); furniture.move(b, m, 1); noise('water'); return 'Filled a bottle. Boil it at a fire. That was the last of it'; } });
    if (b.what === 'fridge') {
      const open = furniture.opened(b, 'doors'), cold = furniture.opened(b, 'freezer'), out = furniture.opened(b, 'drawer'), swing = (m: 'doors' | 'freezer' | 'drawer', to: number) => { furniture.move(b, m, to); if (m === 'drawer') sounds.scuff(); else sounds.latch(to > 0); return ''; };
      if (mine_()) list.push({ say: 'open your storage', act: () => { openUp('house'); return ''; } });
      list.push({ say: `${open ? 'shut' : 'open'} the fridge`, act: () => { if (open && out) swing('drawer', 0); return swing('doors', open ? 0 : 1); } });
      if (open) list.push({ say: `${out ? 'push the drawer in' : 'pull the drawer out'}`, act: () => swing('drawer', out ? 0 : 1) });
      list.push({ say: `${cold ? 'shut' : 'open'} the freezer`, act: () => swing('freezer', cold ? 0 : 1) });
    } else if (b.what === 'tub') {
      const on = furniture.opened(b, 'tap'), shut_ = furniture.opened(b, 'plug'); list.push({ say: `turn the taps${on ? ' back' : ''}`, act: () => { furniture.move(b, 'tap', on ? 0 : 1); sounds.click(); return on ? '' : 'They cough, and stay dry'; } });
      list.push({ say: shut_ ? 'pull the plug out' : 'put the plug in', act: () => { furniture.move(b, 'plug', shut_ ? 0 : 1); sounds.click(); return ''; } });
    } else if (b.what === 'toilet') {
      const up = furniture.opened(b, 'lid'), off = furniture.opened(b, 'tank');
      if (!dry && pack.count('bottle')) list.push(fill('from the tank', 'tank'));
      list.push({ say: `${up ? 'put the lid down' : 'lift the lid'}`, act: () => { furniture.move(b, 'lid', up ? 0 : 1); sounds.latch(!up); return ''; } });
      list.push({ say: `${off ? 'put the tank cover back' : 'look in the tank'}`, act: () => { furniture.move(b, 'tank', off ? 0 : 1); sounds.scuff(); return off ? '' : dry ? 'The tank is empty' : 'There is water in it. An empty bottle would hold it'; } });
      list.push({ say: 'flush it', act: () => { furniture.move(b, 'flush', 1); sounds.click(); if (dry) return 'Nothing. The tank is empty'; picked.set(key, 1e9); noise('water'); return 'It flushes. That was the last of the water in it'; } });
    } else {
      if (dry && mine_()) return null; // its cupboards are yours
      if (!dry && pack.count('bottle')) list.push(fill('at the tap', 'tap'));
      const on = furniture.opened(b, 'tap'); list.push({ say: `turn the tap${on ? ' back' : ''}`, act: () => { furniture.move(b, 'tap', on ? 0 : 1); sounds.click(); return on ? '' : dry ? 'It coughs, and stays dry' : 'Brown water drips out. There is a bottle of it in the pipes'; } });
      const open = furniture.opened(b, 'doors'); list.push({ say: `${open ? 'shut' : 'open'} the cupboards`, act: () => { furniture.move(b, 'doors', open ? 0 : 1); sounds.latch(!open); return ''; } });
    }
    return oneOf({ key, list });
  };
  /** The generator, what it runs on, the axe on the wall, and the tanks of the dead cars. */
  const gassing = (): Chore | null => {
    const { g, can } = power, key = keyFor('search'), by = (p: Pt & { y: number }, reach: number) => Math.hypot(p.x - player.x, p.z - player.z) < reach && Math.abs(p.y - player.y) < 1.2 && facing(player, p, 2) !== null;
    if (can && by(can, 1.4)) return { hint: `${key} to take the can of gas`, at: { x: can.x, y: can.y + 0.42, z: can.z }, act: () => { if (pack.add({ id: 'gas', n: 1 })) return say2('Your pack is full'); power.can = null; picked.set('gas:first', 1e9); sounds.scuff(); say2('A full can of gas. Pour it in the generator'); } };
    if (axeOn && !picked.has(TAKEN) && by({ ...axeOn, y: player.y }, 1.7) && Math.abs(axeOn.y - player.y) < 2.2) return !picked.has(BROKEN) ? { hint: `${PLATE.join(', ')}. ${keyFor(isGun(arms.id) ? 'bash' : 'fire')} to break the glass`, act: () => say2('There is glass in front of it. A hit breaks it, and the dead will hear it') } : { hint: `${key} to take the fire axe`, at: axeOn, act: () => { if (pack.add({ id: 'fireaxe', n: 1 })) return say2('Your pack is full'); picked.set(TAKEN, 1e9); arms.took('fireaxe'); wants.pick = 'melee'; mourning = performance.now() + 30000; memorial.show('empty'); sounds.scuff(); say2('A fire axe. Heavy, and still sharp. It brings trees down fast'); } };
    const jammed = onEngine(insides, LOCKER), valve = onEngine(insides, VALVE);
    if (jammed && !picked.has(PRIED) && by(jammed, 1.5)) return !pack.count('crowbar') ? { hint: 'This locker is bent shut. A crowbar would open it' } : { hint: `${key} to pry the bent locker open`, now: true, act: () => levering(() => { if (picked.has(PRIED)) return; picked.set(PRIED, 1e9); pried(); sounds.clank(0.7); hammered = performance.now() + 400; say2('The door comes off. Nobody ever got into this one'); }) };
    if (valve && by(valve, 1.4)) {
      const { all, now } = waterLeft(picked, land.clock.hours), n = Math.min(now, pack.count('bottle')); if (!all) return { hint: 'The tank of the engine is dry' }; if (!now) return { hint: 'Only a drip comes out. By tomorrow the pipe has run full again' }; if (!n) return { hint: 'There is old water in the tank. It takes an empty bottle' };
      return { hint: `${key} to fill ${n > 1 ? `${n} bottles` : 'a bottle'} from the tank`, act: () => { let k = 0; for (; k < n && pack.count('bottle') && pack.room('river'); k++) { const took = fromTank(picked, land.clock.hours); if (!took) break; pack.take('bottle'); pack.add({ id: 'river', n: 1 }); for (const [name, until] of took) picked.set(name, until); } if (!k) return say2('Your pack is full'); noise('water'); say2(`Filled ${k > 1 ? `${k} bottles` : 'a bottle'}. It is older than you think: boil it at a fire`); } };
    }
    const yard = grills.find((k) => Math.hypot(k.x - player.x, k.z - player.z) < 1.7 && by(k, 1.7)); if (yard && (hooked(yard, picked) || !picked.has(grateKey(yard)))) return oneOf({ key: `grill ${yard.plot}`, none: '', list: [
      ...(hooked(yard, picked) ? [{ say: 'unhook the propane tank', act: () => { if (pack.add({ id: 'propaneTank', n: 1 })) return 'Your pack is full'; picked.set(grillKey(yard), 1e9); grillsDrawn.show(player); sounds.clank(0.4); return 'A propane tank. It runs a generator for about a night'; } }] : []),
      ...(!picked.has(grateKey(yard)) ? [{ say: 'take the grate out', act: () => { if (pack.add({ id: 'grate', n: 1 })) return 'Your pack is full'; picked.set(grateKey(yard), 1e9); sounds.clank(0.4); return 'The grate of a barbecue. Over a campfire it makes room for four pans or pots'; } }] : []),
    ] });
    if (g && !g.held && by(g, 1.5)) {
      const list: Choice[] = [];
      const fuel = FUELS.find((f) => pack.count(f) && canPour(g, f)), fill: Choice | null = fuel === 'propaneTank' ? { say: 'hook a tank up to it', act: () => { if (!canPour(g, fuel) || !pack.take(fuel)) return ''; pour(g, fuel); sounds.clank(0.5); return `${gauge(g)}. About one night`; } } : fuel === 'gas' ? { say: 'pour the gas in', act: () => { if (!pack.take('gas') || !pour(g, 'gas')) return ''; if (pack.add({ id: 'gascan', n: 1 })) take([{ id: 'gascan', n: 1 }]); noise('water'); return `${gauge(g)}. Empty cans can be filled from old cars`; } } : null;
      if (fill && g.left < 1) list.push(fill);
      if (g.on) list.push({ say: 'switch it off', act: () => { g.on = false; sounds.click(); return gauge(g); } });
      else list.push({ say: 'pull the cord', act: () => { powerDrawn.tug(); sounds.thump(); const did_ = pull(g, ++power.pulls); if (did_ === 'dry') return g.propane ? 'Its tank is empty. It takes a full one, the kind that hangs on a grill' : 'It is empty. It takes a propane tank or a can of gas'; if (did_ === 'cough') return 'It coughs. Pull again'; power.pulls = 0; power.call = 0; return `It runs. ${gauge(g)}. The dead will hear it`; } });
      if (fill && g.left >= 1) list.push(fill);
      if (!g.on) list.push({ say: 'pick it up. It is heavy', act: () => { if (pack.add({ id: 'generator', n: 1 })) return 'Your pack is full'; g.held = true; reboxed(); sounds.scuff(); return 'Set it down again on the Crafting tab'; } });
      return oneOf({ key: `power ${g.on}`, list, also: `. ${gauge(g)}` });
    }
    if (!pack.count('gascan')) return null;
    const car = CLUTTER.items.find((i) => !i.line && (i.kind === 'sedan' || i.kind === 'wagon' || i.kind === 'pickup') && Math.hypot(i.x - player.x, i.z - player.z) < 4 && sdPolygon(player, i.points) < 1 && facing(player, i, 4) !== null && !picked.has(`gas:${plant_(i)}`));
    return car ? { hint: `${key} to fill your can from its tank`, act: () => { if (!pack.take('gascan')) return; picked.set(`gas:${plant_(car)}`, 1e9); take([{ id: 'gas', n: 1 }]); noise('water'); say2('A can of gas'); } } : null;
  };
  /** Set down in front of you, out of your pack. */
  const setPower = () => {
    const no = ready_(); if (no) return no; if (!pack.count('generator')) return 'You carry no generator';
    const at = standBox(player, [], [...boxes.map((b) => ({ x: b.x, z: b.z, r: 0.8 })), ...rolls.map((r) => ({ x: r.x, z: r.z, r: 1.3 })), ...fires.map((f) => ({ x: f.x, z: f.z, r: 1.5 }))], ground_()); if (typeof at === 'string') return at.replace('a box', 'it');
    pack.take('generator'); power.g = { ...at, left: power.g?.left ?? 0, on: false, held: false }; reboxed(); route.forget(at.x, at.z, 1.5); sounds.scuff(); return 'The generator stands in front of you';
  };
  /** It burns its gas, and everything dead near it comes to see what it is. */
  const running = (dt: number) => {
    const { g } = power, live_ = playing() || live.on, now = land.clock.hours, far = g ? Math.hypot(g.x - player.x, g.z - player.z) : Infinity;
    if (g && burn(g, now - power.hours) && far < 60) say2('The generator has stopped. The tank is empty'); power.hours = now;
    if (g?.on && live_ && (power.call -= dt) <= 0) { power.call = CALLS; for (const k of horde.all) if (k.here && k.mind.state === 'wander' && Math.hypot(k.walker.x - g.x, k.walker.z - g.z) < HUM) k.mind.hold(g); }
    powerDrawn.update(dt, g, power.can, live_ ? Math.max(0, 1 - far / 55) ** 2 : 0, Math.min(far, power.can ? Math.hypot(power.can.x - player.x, power.can.z - player.z) : Infinity));
  };
  /** Where its light hangs, while it runs. */
  const workLight = () => { const { g } = power; if (!g?.on) return []; const s = Math.sin(g.yaw), c = Math.cos(g.yaw), u = 0.34, v = 0.06; return [{ x: g.x + u * c + v * s, y: g.y + LAMP_HIGH, z: g.z - u * s + v * c, work: true as const }]; };
  /** Street lamps you put up: the nearest of them lights the ground too. */
  const streetLights = () => placed_.filter((p) => p.id === 'lamp_post' && shines(p, power.g?.on ? power.g : null)).map((p) => ({ ...lightAt(p), work: true as const }));
  /** What there is to do at the water, what you need most first. */
  const atWater = (): Chore | null => {
    const x = player.x - Math.sin(player.yaw) * 1.1, z = player.z - Math.cos(player.yaw) * 1.1; if (deckAt(player.x, player.z, player.y) > -Infinity) return null;
    const wet = Math.max(inWater(x, z), inWater(player.x, player.z)) > 0.04, list: Choice[] = [], n = Math.min(pack.count('bottle'), pack.room('river') + 3);
    const drink: Choice | null = wet && needs.water < 95 ? { say: 'drink. It is not clean', act: () => { needs.take({ wets: 40 }); noise('water'); if (needs.sick || Math.random() >= FOUL) return 'You drink from the river'; needs.sick = ILL; return 'That was bad water. You feel sick'; } } : null;
    if (drink && needs.water < 20 && !pack.count('water')) list.push(drink); // else the bottle comes first, if you have one
    if (pack.count('rod') && castAt(player, inWater)) list.push({ say: 'cast your line', act: () => { castOut(); return ''; } });
    if (wet && n) list.push({ say: `fill ${n > 1 ? `${n} bottles` : 'your bottle'}`, act: () => { let k = 0; while (pack.count('bottle') && pack.room('river')) { pack.take('bottle'); pack.add({ id: 'river', n: 1 }); k++; } if (!k) return 'Your pack is full'; noise('water'); return `Filled ${k > 1 ? `${k} bottles` : 'a bottle'}. Boil it at a fire`; } });
    if (drink && !list.includes(drink)) list.push(drink);
    return list.length ? oneOf({ key: `water ${list.map((c) => c.say[0]).join('')}`, list }) : null;
  };
  /** What to say about the last save, on the menu. */
  /** Written down, and it is the game you played last. */
  const keepIt = (s: Save): boolean => { if (!store || !keep(store, s)) return false; if (DISK && SHELF) touch(DISK, SHELF.slot, Date.now(), shot_); return true; };
  const lastSave = (hours: number) => { lastKept = hours; keeper.kept(); if (!together) menu.saved(hours); };
  /** It keeps itself every few minutes and when the page goes away, so you go on where you stood. */
  const keeper = new Keeper(), safe = () => !!store && mayKeep({ started: menu.started, room: !!together, horde: raid.on, down: down > 0, asleep: asleep > 0, flying: !!fly, leaving });
  const parts = () => { if (safe()) checkpoint(true); }; window.addEventListener('pagehide', parts); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') parts(); });
  /** The tab shuts by accident, or a side button goes back a page: if you have played more than a minute since your save, the browser asks first. Not while we work on it, where the page loads itself again all the time. */
  let lastKept = land.clock.hours; if (import.meta.env.PROD) window.addEventListener('beforeunload', (e) => { if (menu.started && !parting && !safe() && land.clock.hours - lastKept > 1) e.preventDefault(); });
  /** What you lie on here. */
  const onWhat = () => sleepsOn(rolls, player, bedSeat() !== null, campAt('bedroll', player, 1.3) !== null);
  /** Every place you can wake up at that is still there: the beds you slept in, the last one first, and your tents. */
  const wakesNow = (): Wake[] => {
    const all = wakes_.filter((w) => !!rollBy(rolls, w) || !!cotBy(placed_, w) || spotBy(rooms, w, 1.1, (q) => q.what === 'bed') !== null || campAt('bedroll', w, 1.3) !== null);
    for (const t of placed_) if (t.id === 'tent' && freeIn(t, rolls).length < 2 && !all.some((w) => Math.hypot(w.x - t.x, w.z - t.z) < SAME)) { const r = rolls.find((q) => Math.hypot(q.x - t.x, q.z - t.z) < 1); if (r) all.push({ x: r.x, y: r.y, z: r.z, yaw: t.yaw, on: r.bag ? 'bag' : 'roll' }); } return all;
  };
  const wakeName = (w: Wake): string => { if (tentBy(placed_, w)) return 'Your tent'; const s = within({ x: w.x, y: w.y + 0.5, z: w.z }); return `${w.on === 'bed' ? 'The bed' : w.on === 'bag' ? 'Your sleeping bag' : 'The bedroll'}${s ? ` in ${homes.has(homeKey(s)) ? 'your house' : 'the house'}` : ''} ${whereTo(player, w)}`; };
  /** You died, and there is more than one place to wake up at: you choose. */ let waking_: { all: Wake[]; i: number } | null = null;
  /** True once it is settled. */
  const wakesAt = (): boolean => {
    if (!waking_) { const all = wakesNow(); if (all.length < 2) { if (all.length) home = all[0]!; return true; } waking_ = { all, i: 0 }; freed = false; }
    const { all } = waking_, i = ((waking_.i % all.length) + all.length) % all.length, w = all[i]!; if (freed && on('search')) { home = { x: w.x, y: w.y, z: w.z, yaw: w.yaw }; waking_ = null; return true; }
    say2(`Where do you wake up? ${wakeName(w)}. ${keyFor('search')} to wake up there, ${keyFor('swap')} for another (${i + 1} of ${all.length})`); return false;
  };
  /** Keeps everything, from here. Where you save is where you wake up. */
  const save = (): boolean => {
    if (raid.on) { say2('You cannot save while the horde is here'); return false; }
    home = { x: player.x, z: player.z, yaw: player.yaw, y: player.y }; wakes_.splice(0, Infinity, ...sleptAt(wakes_, { x: player.x, y: player.y, z: player.z, yaw: player.yaw, on: onWhat() })); if (together) return false; // a world for two is not kept, but you wake up here
    const s = all_(home);
    if (!keepIt(s)) { say2('Not saved: this browser will not keep anything for this page'); return false; }
    lastSave(s.hours); return true;
  };
  /** Everything as it is now. */
  const all_ = (home: Stood): Save => {
    for (const [k, until] of picked) if (until <= land.clock.hours) picked.delete(k);
    return { v: 1, saw: true, place: HERE, away: saved?.away ?? {}, hours: land.clock.hours, home, ...(atStore || saved?.store ? { store: true as const } : {}), furnished: true, kitted: true, wakes: wakes_, health, ...(wound.open ? { wound: true as const } : {}), food: needs.food, water: needs.water, energy: needs.energy, ...(needs.tired ? { tired: Math.round(needs.tired * 10) / 10 } : {}), rested: needs.rested, fit: Math.round(needs.fit * 10) / 10, ...(baits.length ? { baits: baits.map(({ x, y, z, left }) => ({ x, y, z, left })) } : {}), goods: { full: needs.full, warm: needs.warm, strong: needs.strong, awake: needs.awake }, recipes: [...recipes_], pack: pack.stacks, worn: pack.worn, held: arms.id, ammo: arms.ammo, pump: true, rifle: true, ...(rack.kept ? { fitted: rack.kept } : {}), phone: charge, sick: needs.sick, found: [...found_], ...(Object.keys(seen_).length ? { seen: Object.fromEntries(Object.entries(seen_).map(([k, v]) => [k, packSeen(v)])) } : {}), done: [...done_], hordes, beds: beds.map(({ wet, crop, grown, fed }) => ({ wet, crop, grown, ...(crop && fed ? { fed: true as const } : {}) })), rolls, fires, ...(dishes.length ? { dishes } : {}), ...(downed_.length ? { trunks: downed_.map((d) => ({ x: d.x, z: d.z, way: Math.atan2(d.dir.x, d.dir.z), logs: d.logs, branches: d.branches, ...(d.size < 1 ? { size: d.size } : {}) })) } : {}), looked: Object.fromEntries(looked), picked: Object.fromEntries(picked), cars: trucks.map((t) => t.car), laid, who, friend: friend.keep(), tier: raid.tier, stocked, doors: Object.fromEntries(doors.map((o) => [o.key, o.open])), ways: keepWays(ways), stood: raid.stood, level, bags, homes: keepHomes(homes), ...(power.g ? { power: { ...power.g, place: HERE } } : saved?.power ? { power: saved.power } : {}), built: packPieces(built!.all), plans: packPieces(built!.plans), ...(sites.length ? { sites: sites.map((s) => ({ ...s, has: { ...s.has } })) } : {}), houses: { ...built!.town(), [SINCE]: KNOWS }, boxes: keepBoxes(boxes), things: keepThings(placed_) };
  };
  /** The game keeps itself at sunset before a horde, and once it is over, so closing the page in between takes you back to sunset and never to half a horde. You go on from where you stand; where you wake up stays the same. */
  let owed = false;
  const checkpoint = (now = false) => {
    if (!now && saved && Math.abs(land.clock.hours - saved.hours) < 0.1) return; // it has only just been loaded
    const s = all_(home ?? (atStore ? { ...STORE_AT } : { x: start_.x, z: start_.z, yaw: 0 })), { x, y, z, yaw } = player;
    if (carry) s.laid = [...s.laid, { ...carry, x, y, z, yaw }];
    if (!home) s.unslept = true;
    s.at = { x, z, yaw, y, car: ride ? trucks.indexOf(ride.t) : null, mate: friend.aboard, stay: ride?.engine ? 'running' : 'still' };
    if (keepIt(s)) lastSave(s.hours); else say2('Not saved: this browser will not keep anything for this page');
  };
  /** Off down the road to the next place. It is another page: everything is kept, and the page loads again there. */
  let leaving = false, barred = false, told2 = CAME !== undefined;
  const goOn = (g: Gate) => {
    if (leaving) return; if (together) return say2('The other town is not open yet when two play together'); leaving = true;
    const by = ride && ride.engine ? { car: trucks.indexOf(ride.t), mate: friend.aboard } : null;
    if (friend.mind.met && !friend.trek) memory.add({ k: 'trip', d: day(), h: Math.round(land.clock.hour * 10) / 10, at: TOWNS[HERE].name, to: TOWNS[g.to].name, t: by ? DRIVES : WALKS, ...(by ? { truck: true as const } : {}) });
    if (carry) setDown(); land.clock.hours += by ? DRIVES : WALKS; land.setHour(land.clock.hour); growing();
    if (!keepIt(cross(all_({ x: player.x, z: player.z, yaw: player.yaw }), g, home, by))) { leaving = false; return say2('This browser will not keep anything for this page, so you cannot leave'); }
    scenicRoad(HERE, g.to, false);
    // Changing only the hash would keep this town's document. Reload after setting the trip direction.
    setTimeout(() => { if (ONCE && SHELF) wantNext(ONCE, { slot: SHELF.slot, fresh: null, go: false }); history.replaceState(history.state, '', tripHash(HERE)); part(); }, 380);
  };
  /** The road you are at the end of, while it asks whether you want to go on; and the one you said no to. */
  let asking_: Gate | null = null, stayed: Gate | null = null; const edge = $('edge');
  const askEdge = (g: Gate | null) => {
    if (asking_ === g) return; asking_ = g; edge.hidden = !g; if (!g) return; stayed = null; sounds.click();
    const w = asks(g, g.to === 'concrete' || !!saved?.away?.[g.to], !!ride), put = (tag: string, text: string, cls = '', into: HTMLElement = edge) => { const e = document.createElement(tag); e.textContent = text; e.className = cls; into.append(e); return e; };
    edge.replaceChildren(); put('h2', w.name); put('p', w.about); put('p', w.ask, 'q'); const row = put('div', ''); for (const [key, says] of [[hands.pad ? padName('A', hands.sony) : 'Y', 'Yes'], [hands.pad ? padName('B', hands.sony) : 'N', 'No']] as const) { const s = put('span', '', '', row); put('kbd', key, '', s); s.append(says); }
  };
  const answer = (yes: boolean) => { const g = asking_; if (!g) return; askEdge(null); if (yes) return goOn(g); stayed = g; };
  /** Near the end of the road you are told where it goes, and at the end you are asked. */
  const roadOut = () => {
    if (leaving || down || fly || fitting || asleep) return askEdge(null); const near = gateBy(HERE, player.x, player.z, TOLD);
    if (!near) { told2 = false; stayed = null; return askEdge(null); }
    prepareRoad(); if (stayed && Math.hypot(stayed.x - player.x, stayed.z - player.z) > AGAIN) stayed = null;
    const { yaw } = ride ? ride.t.car : player, fast = ride ? ride.drive.speed : 0, end = (asking_ && gateBy(HERE, player.x, player.z, asking_ && ride ? TOLD : LEAVES + 6)) || atEnd(HERE, player, { x: Math.sin(yaw) * fast, z: Math.cos(yaw) * fast });
    if (end && raid.on) { askEdge(null); if (!barred) { barred = true; say2('You cannot leave while the horde is after you'); } return; }
    if (end && together) { if (!barred) { barred = true; say2(`The road to ${TOWNS[near.to].name} is not open yet when two play together`); } return; }
    if (!end) askEdge(null); else if (stayed !== end) return askEdge(end);
    barred = false;
    if (!told2) { told2 = true; say2(`${TOWNS[near.to].name} is ${near.km} km on${ride ? '' : `. It takes ${WALKS} hours on foot`}`); }
  };
  /** The bedroll key: roll up the one you are at, lay out the one you carry, or make one. */
  /** Nothing to sleep on: right where you stand. */
  const onGround = () => {
    if (raid.on) return say2('You cannot sleep through this'); if (raid.waits(land.clock.hours)) return say2('No sleep tonight: the horde is coming'); const no = tooNear(); if (no) return say2(cannotRest(no)); if (inWater(player.x, player.z) > 0.05) return say2('It is too wet here');
    if (two()) return lieDown({ x: player.x, z: player.z, y: player.y - 0.1, yaw: player.yaw }); asleep = 1.8; $('sleep').classList.add('on');
  };
  const bedroll = () => {
    if (ride || !free() || using.now || asleep) return;
    if (carry) return say2(`Set the ${NATURE[carry.kind].name} down first`);
    const mine = rollBy(rolls, player), key = keyFor('make'), has_ = (['sleepbag', 'bedroll'] as const).find((id) => pack.count(id));
    const go = (act: () => void, how: Deed) => { bed_ = null; place_ = null; chore_ = { hint: '', act }; using.start('search', how, how === 'put' ? 'bedroll' : undefined); };
    if (mine) return pack.room(mine.bag ? 'sleepbag' : 'bedroll') ? go(() => say2(mover.lift({ is: 'roll', p: mine })), 'rummage') : say2('Your pack is full');
    if (has_) {
      const tent_ = tentBy(placed_, player), free_ = tent_ ? freeIn(tent_, rolls) : [], spot = free_.length ? free_.reduce((a, b) => (Math.hypot(b.x - player.x, b.z - player.z) < Math.hypot(a.x - player.x, a.z - player.z) ? b : a)) : fireBy(fires, { x: player.x - Math.sin(player.yaw) * 1.25, y: player.y, z: player.z - Math.cos(player.yaw) * 1.25 }, 1.5) ? 'Too close to the fire' : lay(player, rolls, ground_());
      if (typeof spot === 'string') return say2(spot);
      return go(() => { if (!pack.take(has_)) return; rolls.push({ ...spot, ...(has_ === 'sleepbag' ? { bag: true as const } : {}) }); rollsDrawn.show(rolls); sounds.scuff(); say2(`${keyFor('search')} at it to save`); }, 'put');
    }
    if (!canMake(pack)) return sleepy(land.clock.hour) ? onGround() : say2(`Bedroll: ${makings(pack)}. Fiber from bushes and ferns, and 3 of it make a rope. At night you can also lie down on the bare ground`);
    go(() => { if (make(pack)) { sounds.scuff(); say2(`Made a bedroll. ${key} to lay it out`); } else say2('Your pack is full'); }, 'sow');
  };
  /** What a good one does is said once, and not for every patty. */
  let lately_: MealId | null = null;
  /** Takes it off the fire, however it turned out. */
  const offFire = (d: Dish): string => {
    const stage = stageAt(d.id, d.secs), all = offIt(d); if (!all) return 'It is not done yet'; dishes.splice(dishes.indexOf(d), 1); dished(); sounds.clank(0.4);
    if (stage === 'raw' || stage === 'nearly') { const fits_ = take(all); return `${item(all[0].id).ills ? 'Still red in the middle. Put it back on, or it will make you sick' : 'As raw as before'}${fits_ ? '' : FULL_}`; }
    const fits = take(all), { name } = DISHES[d.id], good = goodsText(goodsOf(DISHES[d.id].makes, all[0].mix)); if (stage !== 'burnt' && eaten(DISHES[d.id].makes)) { did('meal'); if (d.id === 'stew') did('stew'); } if (stage !== 'charred') moment(stage === 'burnt' ? 'burnt' : 'dish'); if (stage === 'done' && !name.endsWith('s')) lived('meal', { what: name.toLowerCase() });
    return `${stage === 'done' ? `Ready: ${told(all[0])}${good && d.id !== lately_ ? `. ${good}` : ''}` : stage === 'charred' ? `${name}: a bit black, but it will do` : `${name}: burnt. Hardly a meal`}${fits ? '' : FULL_}`;
  };
  /** One, or all that lie there. */
  const offAll = (all: Dish[]): string => { let said = ''; for (const d of [...all]) { const one = offFire(d); if (!said || stageAt(d.id, d.secs) === 'done') said = one; if (stageAt(d.id, d.secs) === 'done') lately_ = d.id; } const n = all.length; return n > 1 ? `${n} of them are off the fire. ${said}` : said; };
  /** What it is called when one of it is in your hand. */
  const ONE_OF: Partial<Record<MealId, [one: string, more: string, pan: string]>> = { patties: ['a patty', 'patties', 'patties'], skewers: ['a skewer', 'skewers', 'skewers'], bread: ['a flatbread', 'flatbreads', 'flatbread'], roastLeg: ['the leg', 'legs', 'the leg'], ribs: ['the ribs', 'racks of ribs', 'the ribs'], rabbit: ['the rabbit', 'rabbits', 'the rabbit'] }, GRATE_ = Object.keys(ONE_OF) as MealId[];
  const oneOfIt = (d: Dish) => { const w = ONE_OF[d.id]; return w ? (d.n > 1 ? w[1] : w[0].replace(/^(an?|the) /, '')) : DISHES[d.id].name.toLowerCase(); };
  /** The recipe book, with the fire you stand at ready for it. */
  let halves: ReturnType<typeof createHalves> | null = null;
  /** What page you have open where you stand, for the other player: over a fire, or at a table or a stove. */ let busy_: 'fire' | 'table' | null = null;
  const openCook = () => { busy_ = fireBy(stoves(), player) ? 'table' : 'fire'; halves!.want('cook'); menu.want('craft', '#craft > div:not([hidden]) .tile.on'); sounds.scuff(); pause(); };
  /** Recipe books on the counters of the diner, the tavern, the bakery and the bookstore. */
  const books_ = booksIn(insides).map((b) => ({ ...b, color: BOOKS[b.id].color, own: BOOKS[b.id].title.replace(/^The /, 'the ') })), booksDrawn = createLying((l) => book(l.color)); scene.add(booksDrawn.object); booksDrawn.show(books_);
  const bookBy = () => { const e = eye_(), d = ahead_(); return books_.find((b) => { const x = b.x - e.x, y = b.y - e.y, z = b.z - e.z, far = Math.hypot(x, y, z); return far < 2.1 && (x * d.x + y * d.y + z * d.z) / far > (learned(b.id, recipes_).fresh.length ? 0.86 : 0.97); }) ?? null; };
  const readBook = (b: (typeof books_)[number]) => { const { fresh, say } = learned(b.id, recipes_); for (const q of fresh) recipes_.add(q); sounds.scuff(); if (fresh.length) moment('find'); say2(say); }; // it stays where it is: everybody who plays here has to come and read it (Chris, Dec 30, 2026)
  /** The book before you. One you have not read goes before the drawers behind it. */ const toRead = (fresh: boolean): Chore | null => { const b = bookBy(); return b && (!fresh || learned(b.id, recipes_).fresh.length) ? { hint: `${keyFor('search')} to read ${b.own}`, now: true, act: () => readBook(b) } : null; };
  /** The table of yours you look at. */
  const tableHere = (what: 'prep' | 'craft'): Placed | null => { const q = pointedAt(placed_.filter((p) => furn(p.id).does === what), eye_(), ahead_(), 2.3); return q && (cast(eye_(), ahead_(), q.t, world)?.distance ?? Infinity) > q.t - 0.3 ? q.p : null; };
  /** What you are at on a table. It counts as you left it when you began. */
  let job_: Work | null = null, beat_ = 0;
  /** All you can do there, in the order you would do it. Everything you carry goes through at once. `flat`: only a knife and something to cut on. */
  const prepping = (flat = false, on: Placed | null = null): Chore | null => {
    if (flat && (player.pitch > -0.28 || !canCut(pack) || !benchHere())) return null;
    const ids = (flat ? FLAT : PREP_IDS).filter((id) => batch(id, pack) > 0); if (flat && !ids.length) return null;
    const list = ids.map((id): Choice => { const n = batch(id, pack); return { say: sayPrep(id, pack), how: PREPS[id].how, long: secsFor(id, n), act: () => { const { made, say } = prepare(id, pack); if (made) sounds.scuff(); job_ = null; return say; } }; });
    const c = on ? yours({ is: 'thing', p: on }, list, ids.length ? '' : `. ${wanting(pack)}`) : oneOf({ key: `prep ${list.map((q) => q.say).join()}`, list, none: wanting(pack) }); if (ids.length && !using.now) { const id = ids[turn_ % (ids.length + (on ? 1 : 0))]; job_ = id ? { id, n: batch(id, pack) } : null; } return c;
  };
  /** The same for whoever draws it, and the sounds it makes. */
  const atTable = (): Job | null => {
    const deed = using.now?.what === 'search' ? using.deed : null; if (!deed || !job_ || PREPS[job_.id].how !== deed.how) return null; const { id, n } = job_, { how } = PREPS[id], beat = Math.min(1, Math.max(0, (deed.k - 0.3) / 0.4)), down_ = how === 'pound' || how === 'slice';
    if (deed.k >= 0.3 && (down_ ? beat > 0.9 && beat_ <= 0.9 : beat_ < 0.5 && beat >= 0.5)) { if (how === 'pound') sounds.pound(0.2); else if (how === 'slice') sounds.knock(); else if (how === 'crank') sounds.clank(0.05); else sounds.scuff(); } beat_ = beat;
    return workAt(prepTables(), player, { id, n }, using.now!.k, deed);
  };
  /** What the other player does at a table. Yours is drawn first: there is food for one. */
  const theirWork = (): Job | null => { const p = together?.theirs(); return p ? workAt(prepTables(), p.s, p.more.prep ?? null, p.s.use?.k ?? null, p.s.deed ?? null) : null; }, prepTables = () => placed_.filter((p) => p.id === 'prep');
  /** One of the two tables or a fire barrel, in front of you or as near to that as there is room. */
  /** Your companion stands by with their tarp and their sleeping bag, and whatever else they carry. */
  const matePack = (): Pack | null => (!together && friend.mind.met && friend.mind.down === null && !friend.trek && Math.hypot(friend.walker.x - player.x, friend.walker.z - player.z) < 30 ? friend.mind.pack : null);
  const forTent = (): Pack => { const m = matePack(); return m ? new Reach(pack, [m]) : pack; };
  const sitesDrawn = createSites(wholeModel); scene.add(sitesDrawn.object); const sited = () => { sitesDrawn.show(sites); sitesDrawn.update(player); }; sited();
  /** Why what is marked out cannot go up yet, though all of it is there. */
  const notYet = (s: Site): string | null => (nailed(s.id) && !pack.count('hammer') && !matePack()?.count('hammer') ? 'It takes a hammer to put it up' : s.id !== 'tent' && [player, ...(matePack() ? [friend.walker] : []), ...(together && twin.object.visible ? [apart] : [])].some((w) => farFrom(asThing(s), w) < 0.2 && Math.abs(w.y - s.y) < 1.5) ? 'Somebody stands in the way' : null);
  /** All of it is there, and up it goes. What came of it, in words. */
  const raiseUp = (s: Site): string => {
    const no = notYet(s); if (no) return no; const i = sites.indexOf(s); if (i < 0) return ''; sites.splice(i, 1); sited(); const { id } = s, label = labelOf(id).toLowerCase(), made_ = thingOf(id, s); built!.putThere(made_); ringed_ = 0;
    if (id === 'tent') { const two_ = [pack, matePack()].map((p) => !!p?.take('sleepbag')); bagsIn(made_).forEach((b, k) => { if (two_[k]) rolls.push({ ...b, bag: true }); }); rollsDrawn.show(rolls); sounds.scuff(); arms.keep(); return two_.some(Boolean) ? `The tent is up. ${keyFor('search')} at your sleeping bag to save, and at night to sleep` : `The tent is up. Lay out a bedroll in it: ${keyFor('make')}`; }
    if (id === 'barrel') sounds.clank(0.4); else if (nailed(id)) sounds.nail(); else sounds.scuff(); arms.keep(); return `The ${label} stands${id === 'barrel' ? '. It needs a branch' : furn(id).holds ? `. ${keyFor('search')} at it to open it` : ''}`;
  };
  /** Somebody puts in what they have. What came of it. */
  const putIn = (s: Site, from: Pack[], who_ = ''): string => { const went = throwIn(s, from); sited(); const first = went.length ? `${who_ ? `${who_} put in` : 'You put in'} ${sitePart(went)}. ` : ''; if (went.length) sounds.scuff(); return isFull(s) ? `${first}${raiseUp(s)}` : `${first}The ${labelOf(s.id).toLowerCase()} ${stillNeeds(s)}`; };
  /** Out of the crafting menu: you look for the spot, and that is the go. What you carry goes in at once, and the rest when it is there. */
  const markOut = (id: SiteId) => (): string => {
    const no = ready_() ?? (using.now || sat || !free() ? 'Not now' : null); if (no) return no; if (sites.length >= MOST_SITES) return 'You have begun enough already. Finish some of it first';
    mover.mark(`whole_${id}`, (at) => { if (sites.some((q) => farFrom(asThing(q), at) < 0.4 && Math.abs(q.y - at.y) < 1)) return 'Something is marked out there already'; const s: Site = { id, x: at.x, y: at.y, z: at.z, yaw: at.yaw, has: {} }; sites.push(s); return putIn(s, [reach_()]); }); enter(); return '';
  };
  /** What is marked out and you look at. `some`: only if there is something to do for it now. */
  const siteHere = (some: boolean): Chore | null => {
    if (built!.on || carry || !sites.length) return null; const q = pointedAt(sites.map(asThing), eye_(), ahead_(), 2.6), s = q && sites.find((p) => p.id === q.p.id && p.x === q.p.x && p.z === q.p.z); if (!q || !s || (cast(eye_(), ahead_(), q.t, world)?.distance ?? Infinity) < q.t - 0.14) return null;
    const mine = wouldFit(s, [pack]), full = isFull(s), no = full ? notYet(s) : null; if (some && !mine.length && (!full || no)) return null;
    return oneOf({ key: `site ${s.id} ${sitePart(partsIn(s))} ${mine.length}`, list: [...(full && !no ? [{ say: 'put it up', how: 'put' as const, act: () => raiseUp(s) }] : mine.length ? [{ say: `put in ${sitePart(mine)}`, how: 'put' as const, act: () => (sites.includes(s) ? putIn(s, [pack]) : '') }] : []), { say: 'give it up and take the parts back', how: 'take' as const, act: () => { const i = sites.indexOf(s); if (i < 0) return ''; sites.splice(i, 1); sited(); const back = partsIn(s); return back.length ? `Took back: ${sitePart(back)}${take(back) ? '' : FULL_}` : 'Never mind, then'; } }], also: `. ${labelOf(s.id)}: ${no ?? stillNeeds(s)}` });
  };
  const roomFor_ = (id: TableId | StandId | 'big_bench' | 'big_crate'): { x: number; y: number; z: number; yaw: number } | null => {
    const { x0, x1, z0, z1 } = furn(id); const big_ = id === 'tent'; for (const far of big_ ? [2.3, 2.7] : [1.45, 1.8, 2.2]) for (const turn of [0, 0.5, -0.5, 1, -1]) {
      const yaw = player.yaw + turn, x = player.x - Math.sin(yaw) * far, z = player.z - Math.cos(yaw) * far, y = floorAt(x, z, player.y + 0.4), all = [x0, 0, x1].flatMap((u) => [z0, 0, z1].map((v) => onTable({ x, z, yaw }, u, v)));
      if (all.every((p) => !push(p.x, p.z, 0.12, player.y) && inWater(p.x, p.z) < 0.05 && Math.abs(floorAt(p.x, p.z, player.y + 0.4) - y) < (big_ ? 0.4 : 0.22)) && !(furn(id).sky && Number.isFinite(around.over(x, z, y + 0.5))) && !(big_ && (insideAt(x, z) || fires.some((f) => Math.hypot(f.x - x, f.z - z) < 2.1))) && cast(eye_(), (({ x: a, y: b, z: c }) => { const l = Math.hypot(a, b, c); return { x: a / l, y: b / l, z: c / l }; })({ x: x - player.x, y: 0.6 - player.eyeY + player.y, z: z - player.z }), far, world) === null) return { x, y, z, yaw };
    } return null;
  };
  /** For trying things out: a prep table and a lit barrel in front of you, and something for every recipe. */
  const kitchen_ = () => {
    const s = Math.sin(player.yaw), c = Math.cos(player.yaw), at = (ahead: number, right: number) => { const x = player.x - s * ahead + c * right, z = player.z - c * ahead - s * right; return { x, z, y: floorAt(x, z, player.y + 0.5) }; }, table = at(1.6, -0.9), fire = at(1.5, 0.95);
    if ([table, fire].some((p) => push(p.x, p.z, 0.5, player.y))) return 'There is something in the way. Try another spot';
    built!.putThere(thingOf('prep', { ...table, yaw: player.yaw })); built!.putThere(thingOf('barrel', { ...fire, yaw: player.yaw }, '', [], land.clock.hours + 12)); for (const q of MEAL_IDS) recipes_.add(q);
    const left = take(([['raw', 6], ['nettle', 3], ['onion', 8], ['branch', 4], ['cattail', 4], ['river', 3], ['potato', 6], ['oyster', 4], ['tomato', 3], ['beans', 1]] as [ItemId, number][]).map(([id, n]) => ({ id, n }))); return `There it is, with something for every recipe${left ? '' : FULL_}. Look at the table first`;
  };
  /** The crafting page, with your table ready for it. */
  const openTable = () => { busy_ = 'table'; halves!.want('table'); menu.want('craft', '#craft > div:not([hidden]) .tile.on'); sounds.scuff(); pause(); };
  /** What you can do with something of yours: what it is for, and then to carry it off whole. Hold the key and you take it apart, as with everything in town. A fire has to be out first. */
  /** A piece of wood for the fire: one line for each kind you carry, while there is room on it. */
  /** A barbecue grate goes over your campfire, and off it again while nothing stands on it. */
  const grates = (f: Fire | null): Choice[] => (!f || !fires.includes(f) || dishesAt(dishes, f).length ? [] : f.grate ? [{ say: 'take the grate off', how: 'take', act: () => { if (pack.add({ id: 'grate', n: 1 })) return 'Your pack is full'; delete f.grate; dished(); sounds.clank(0.4); return ''; } }]
    : pack.count('grate') ? [{ say: 'lay the grate over it', how: 'put', act: () => { if (!pack.take('grate')) return ''; f.grate = true; dished(); sounds.clank(0.4); return 'The grate lies over the fire. It has four places now'; } }] : []);
  const stokes = (f: { until: number; wood?: Wood[] }, fed: () => void): Choice[] => (!roomOn(f, land.clock.hours) ? [] : WOODS.filter((id) => pack.count(id)).map((id) => ({ say: id === 'log' ? 'put a log on' : id === 'drywood' ? 'put dry firewood on' : 'put a branch on', act: () => { if (!pack.take(id)) return ''; putWood(f, land.clock.hours, id); fed(); sounds.scuff(); return `Wood on the fire: ${woodOn(f, land.clock.hours).length} of ${WOOD.slots}`; } })));
  /** The wood comes out, and the coals keep your camp. */
  const unload = (f: Fire): Choice => ({ say: 'take the wood out', how: 'take', act: () => { const back = takeWood(f, land.clock.hours), all = take(back); sounds.scuff(); return `Only coals now. They hold a smaller camp for ${Math.round(glows(f, land.clock.hours))} hours${back.length ? `. You have ${back.map(told).join(', ')} back${all ? '' : FULL_}` : ''}`; } });
  const putOut = (f: { until: number }): Choice => ({ say: 'put the fire out', how: 'put', act: () => { f.until = land.clock.hours; sounds.scuff(); return 'The fire is out'; } });
  const yours = (m: Mine, uses: Choice[], also = '', /** Comes after picking it up, so nobody does it by mistake. */ last: Choice[] = []): Chore => {
    const on = fireIn(m, land.clock.hours), no = mover.stops(m), can = !no && toolFor(apartOf(m).tool, (id) => pack.count(id)) !== null, list = [...uses]; if (on) list.push(putOut(m.p as Fire));
    else if (mover.movable(m) && !built!.on && !carry) list.push({ say: `${m.is === 'roll' ? 'roll' : 'pick'} up the ${mineName(m)}${can && (uses.length || also) ? ', or hold it to take it apart' : ''}`, how: 'take', ...(no ? { now: true } : {}), act: () => mover.lift(m) });
    if (list.length) list.push(...last); return oneOf({ key: `mine ${m.is} ${uses.map((u) => u.say).join()}`, list, also, none: also.replace(/^\. /, '') });
  };
  /** What you could sit on that you have with you: a seat you picked up, or a log. */
  const seatHad = (): { says: string; id: Placed['id']; from: ItemId } | null => { for (const s of pack.stacks) { const id = isWhole(s.id) ? furnOf(s.id) : null; if (id && furn(id).does === 'seat') return { says: `the ${furn(id).name.toLowerCase()}`, id, from: s.id }; } return pack.count('log') ? { says: 'a log to sit on', id: 'log_stool', from: 'log' } : null; };
  /** The free spots round the fire beside you: for a minute after you made it, and whenever you have something to put there. */
  const seatsNow = (): SeatSpot[] => { const now = land.clock.hours, f = fires.find((q) => Math.hypot(q.x - player.x, q.z - player.z) < SIT_AT.near && Math.abs(q.y - player.y) < 1.5 && stateOf(q, now) !== 'out'); return !f || ready_() || (performance.now() - fireMade > SIT_AT.shown * 1000 && !seatHad()) ? [] : seatSpots(f, [...placed_, ...boxes, ...rolls, ...fires.filter((q) => q !== f)], ground_()); };
  const fillSeat = (s: SeatSpot): string => {
    const had = seatHad(); if (!had) return 'You have nothing to sit on'; if (Math.hypot(s.x - player.x, s.z - player.z) < 0.5) return 'You stand on it. Step back a little'; pack.take(had.from); built!.putThere(thingOf(had.id, s)); sounds.thump(); arms.keep(); seats_ = seatsNow(); return '';
  };
  const chore = (): Chore | null => {
    const key = keyFor('search'), prey = downed();
    if (prey) return oneOf(prey);
    const site_ = siteHere(true); if (site_) return site_;
    const lamp = pointedAt(placed_.filter((p) => furn(p.id).lamp), eye_(), ahead_(), 2.8);
    if (lamp && (cast(eye_(), ahead_(), lamp.t, world)?.distance ?? Infinity) > lamp.t - 0.3) { const { p } = lamp, dark = !p.off && !shines(p, power.g?.on ? power.g : null); return yours({ is: 'thing', p }, dark ? [] : [{ say: p.off ? 'light it' : 'put it out', act: () => { if (p.off) delete p.off; else p.off = true; sounds.click(); return ''; } }], dark ? '. No power: it needs a running generator near by' : p.wax !== undefined ? `. Good for another ${Math.max(1, Math.round(p.wax))} hour${Math.round(p.wax) > 1 ? 's' : ''}` : ''); }
    const book_ = toRead(false); if (book_) return book_;
    const prep_ = tableHere('prep'), craft_ = tableHere('craft'); if (prep_) return prepping(false, prep_); if (craft_) return yours({ is: 'thing', p: craft_ }, [{ say: craft_.more ? 'make something at the workbench' : 'make something at the table', now: true, act: () => { openTable(); return ''; } }, ...(craft_.more ? [{ say: `open ${craft_.label ? `it: ${craft_.label}` : 'its tabs'}`, act: () => { openUp(craft_ as unknown as Box); return ''; } }] : [])]); const flat_ = prepping(true); if (flat_) return flat_;
    const mine_box = boxHere(); if (mine_box) return yours(boxMine(mine_box), [{ say: `open ${mine_box.label ? `the ${'id' in mine_box ? furn((mine_box as Placed).id).name.toLowerCase() : 'box'}: ${mine_box.label}` : 'id' in mine_box ? `the ${furn((mine_box as Placed).id).name.toLowerCase()}` : 'your storage box'}`, act: () => { openUp(mine_box); return ''; } }]);
    const at_ = seatSeen(seatsNow(), eye_(), ahead_()), seat_ = at_ && seatHad(); if (at_ && seat_) return { hint: `${key} to put ${seat_.says} here`, now: true, act: () => { const no = fillSeat(at_); if (no) say2(no); } };
    const own = rollBy(rolls, player), sees = <T extends { x: number; z: number }>(f: T | null): T | null => (f && !(wants.aim && isGun(arms.id)) && inView(eye_(), ahead_(), { x: f.x, y: player.y, z: f.z }) ? f : null), mineFire = sees(fireBy([...fires, ...stoves()], player)), camp = sees(campAt('campfire', player)), now = land.clock.hours, fire = mineFire ?? (camp && { x: camp.x, z: camp.z, until: lit.get(camp) ?? 0 });
    const beside = fire && (!own || Math.hypot(fire.x - player.x, fire.z - player.z) < Math.hypot(own.x - player.x, own.z - player.z)); // nearer than the bedroll
    const here = dishesAt(dishes, fire ?? null);
    if (fire && beside && (camp || here.length || burns(mineFire!, now))) {
      const on = fire.until > now, list: Choice[] = [], alight = () => { if (!mineFire) { lit.set(camp!, Math.max(fire.until, land.clock.hours + 1)); camps.burn(camp!, true); } sounds.scuff(); };
      // which of the places round the fire you look at, and what there is to do with it
      const at_ = underOf(mineFire ?? camp!), iron = inPan(at_.kind), all_ = [...ironsFor(at_.kind, 'fire'), ...(at_.kind === 'tripod' ? [HOOK] : [])], seen_ = lookedAt(eye_(), ahead_(), all_.map((i) => placeOn(at_, at_.kind, i)), 0.17), place = seen_ < 0 ? null : all_[seen_];
      const off = here.filter((d) => !isWater(d) && offIt(d) !== null), aimed = off.find((d) => place !== null && takesUp(d, at_.kind).includes(place)) ?? null, free_ = (q: MealId) => freeFor(dishes, at_, at_.kind, q), ready = off.find((d) => !['raw', 'nearly'].includes(stageAt(d.id, d.secs))) ?? null;
      const pot = [aimed, ready].find((d): d is Dish => !!d && DISHES[d.id].where === 'pot') ?? null, single_ = off.filter((d) => DISHES[d.id].where !== 'pot'), raws = GRATE_.filter((q) => free_(q).length && portions(q, pack, 1) && hasIron(at_.kind, q));
      const can = [...recipes_].some((q) => free_(q).length && hasIron(at_.kind, q) && portions(q, pack)), open: Choice = { say: 'cook something', now: true, act: () => { openCook(); return ''; } };
      const eat_ = (d: Dish) => ({ say: `eat a bowl of ${DISHES[d.id].name.toLowerCase()}`, now: true, act: () => { const all = bowlOf(d); if (!all) return ''; if (d.n < 1) dishes.splice(dishes.indexOf(d), 1); dished(); take(all); serve(all[0].id, all[0].mix ?? ''); return ''; } });
      const lift_ = (d: Dish) => ({ say: `take the ${oneOfIt(d)} off the fire`, how: 'take' as const, act: () => offFire(d) });
      const early_ = aimed && DISHES[aimed.id].where !== 'pot' && ['raw', 'nearly'].includes(stageAt(aimed.id, aimed.secs)) ? aimed : null; // still raw: the next one goes on first, so you lay four down one after the other
      if (aimed && !early_) list.push(DISHES[aimed.id].where === 'pot' ? eat_(aimed) : lift_(aimed));
      for (const q of raws) for (const salted of (mayHave(q).includes('salt') && portions(q, pack, 1, ['salt']) ? [[], ['salt']] : [[]]) as Extra[][]) list.push({ say: `${iron ? `put ${ONE_OF[q]![2]} in a pan` : `put ${ONE_OF[q]![0]} on the grate`}${salted.length ? ', with camp salt' : ''}`, how: 'put', act: () => { const slots_ = free_(q), d = onIron(at_, q, portions(q, pack, perPlace(q, iron), salted), slots_.find((i) => place !== null && takesUp({ id: q, slot: i }, at_.kind).includes(place)) ?? slots_[0], salted); if (!d) return ''; dishes.push(d); dished(); if (!mineFire) alight(); sounds.scuff(); return ''; } });
      if (ready && !aimed) list.push(DISHES[ready.id].where === 'pot' ? eat_(ready) : lift_(ready));
      if (single_.length > 1 && (ready || (aimed && !early_))) list.push({ say: `take all ${single_.length} off the fire`, how: 'take', act: () => offAll(single_) });
      if (pot) list.push({ say: `take a bowl of ${DISHES[pot.id].name.toLowerCase()} with you. ${pot.n} left`, how: 'take', act: () => { const all = bowlOf(pot); if (!all) return ''; if (pot.n < 1) dishes.splice(dishes.indexOf(pot), 1); dished(); return `Ready: ${told(all[0])}${take(all) ? '' : FULL_}`; } });
      if (can && !raws.length) list.push(open);
      if (early_) list.push(lift_(early_));
      if (pack.count('hare') && canCut(pack)) list.push({ say: sayPrep('skin', pack), how: 'slice', long: secsFor('skin', batch('skin', pack)), act: () => { sounds.cut(); return prepare('skin', pack).say; } });
      // a pot of water: you fill your bottles out of it, drink, or boil rags in it
      const waters_ = here.filter(isWater), kettle = waters_.find((d) => d.slot === place) ?? waters_.find(boiled) ?? waters_[0], rivers = pack.count('river'); let pours_: Choice | null = null;
      if (kettle) {
        const emptied_ = (said: string): string => { const gone = kettle.n < 1 ? offIt(kettle) : null; if (gone) { dishes.splice(dishes.indexOf(kettle), 1); take(gone); } dished(); noise('water'); return gone ? `${said}. The pot is empty` : said; }, n = fillable(kettle, pack), water_: Choice[] = [];
        if (n) water_.push({ say: `fill ${n > 1 ? `${n} bottles` : 'a bottle'} with boiled water`, how: 'take', act: () => { if (!dishes.includes(kettle)) return ''; const k = fillFrom(kettle, pack); if (!k) return 'Your pack is full'; did('boil'); return emptied_(`Filled ${k > 1 ? `${k} bottles` : 'a bottle'}. It is safe to drink`); } });
        if (boiled(kettle) && needs.water < 95) water_.push({ say: 'drink out of the pot', act: () => { if (!dishes.includes(kettle) || !dipOut(kettle)) return ''; needs.take({ wets: item('water').wets }); did('boil'); return emptied_('Hot, and clean'); } });
        if (boiled(kettle) && pack.count('rag') > 1) water_.push({ say: 'boil two rags in it', how: 'put', act: () => { if (!dishes.includes(kettle) || !boiled(kettle) || !pack.spend('rag', 2)) return ''; dipOut(kettle); const fits_ = take([{ id: 'wetRags', n: 1 }]); return `${emptied_('Boiled rags. Dry them on a drying rack, and they are a clean bandage')}${fits_ ? '' : FULL_}`; } });
        if (rivers && kettle.n < POT) water_.push({ say: 'pour in more river water', how: 'pour', act: () => { const k = dishes.includes(kettle) ? addTo(kettle, Math.min(rivers, POT - kettle.n), pack) : 0; if (!k) return ''; if (!mineFire) alight(); dished(); noise('water'); return 'It has to boil again'; } });
        pours_ = { say: kettle.iron ? 'pour it out and take the pot' : 'pour the water out', how: 'take', act: () => { const i = dishes.indexOf(kettle), all = offIt(kettle); if (i < 0) return ''; dishes.splice(i, 1); dished(); noise('water'); return !all || take(all) ? '' : FULL_.slice(2); } };
        if (kettle.slot === place || !list.length) list.unshift(...water_); else list.push(...water_);
      } else if (rivers && (on || camp)) list.push({ say: 'boil your river water', how: 'put', act: () => {
        const slots = freeOn(dishes, at_, at_.kind, 'pot'); if (at_.kind === 'bare') return 'A pot needs a grate over the fire. They lie in old barbecues in backyards'; if (!hasIron(at_.kind, 'boiled')) return 'You need an iron pot. Look in kitchens'; if (!slots.length) return 'There is no place left for a pot';
        const d = onIron(at_, 'boiled', Math.min(rivers, POT), place !== null && slots.includes(place) ? place : slots[0]); if (!d) return ''; dishes.push(d); dished(); if (!mineFire) alight(); noise('water'); return 'The water is on. Fill your bottles when it has boiled';
      } });
      if (here.length && camp && !on && !mineFire) list.push({ say: 'light the fire under it', act: () => { alight(); return ''; } });
      list.push(...grates(mineFire));
      list.push(...stokes(fire, () => { if (!mineFire) { lit.set(camp!, fire.until); camps.burn(camp!, true); } }));
      if (!list.includes(open) && (can || !here.length)) list.push(open);
      if (pours_) list.push(pours_); // never the first thing your hand does
      const first_ = list.length; if (mineFire && on) list.push(fires.includes(mineFire) ? unload(mineFire) : putOut(mineFire));
      const { until } = fire, more = Math.max(1, Math.round(until - now)), also = on ? `. The fire burns about ${more} more hour${more > 1 ? 's' : ''}` : mineFire ? '. The fire is out' : '';
      if (list.length) return oneOf({ key: `fire ${list.map((c) => c.say).join()}`, list, also: first_ > 1 ? '' : also });
      if (here.length) return { hint: on ? '' : 'The fire is out. It needs a branch' };
    }
    if (fire && beside) {
      const on = fire.until > now, burns_ = Math.max(1, Math.round(hoursOf(fire as Fire, now))), state = on ? `Burns about ${burns_} more hour${burns_ > 1 ? 's' : ''}` : mineFire && fires.includes(mineFire) && stateOf(mineFire, now) === 'coals' ? `Only coals. They hold your camp for ${Math.max(1, Math.round(glows(mineFire, now)))} more hours` : 'The fire is out';
      const wood = stokes(fire, () => { if (!mineFire) { lit.set(camp!, fire.until); camps.burn(camp!, true); } }), coals = mineFire && fires.includes(mineFire) && stateOf(mineFire, now) === 'coals' ? mineFire : null;
      if (mineFire && (wood.length || coals || !own || grates(mineFire).length)) { const m: Mine = 'id' in mineFire ? { is: 'thing', p: mineFire as Placed } : { is: 'fire', p: mineFire }; return yours(m, [...grates(mineFire), ...wood, ...(coals ? [{ say: 'put the coals out', how: 'put' as const, act: () => { coals.cold = true; sounds.scuff(); return 'The coals are out. This is no camp any more'; } }] : [])], `. ${state}${on || wood.length || !mover.movable(m) ? '' : '. It needs wood'}`); }
      if (wood.length) return { hint: `${state}. ${key} to ${wood[0].say}`, act: wood[0].act };
    }
    const butt = sees(placed_.find((p) => p.id === 'rain_barrel' && Math.hypot(p.x - player.x, p.z - player.z) < 1.6 && Math.abs(p.y - player.y) < 1.2) ?? null);
    if (butt) {
      const had = bottlesIn(butt), n = Math.min(had, pack.count('bottle')), list: Choice[] = [];
      if (had && needs.water < 95) list.push({ say: 'drink', act: () => { if (!dips(butt, 1)) return ''; needs.take({ wets: item('water').wets }); noise('water'); rainDrawn.update(player); return 'Rain water. It is clean'; } });
      if (n) list.push({ say: `fill ${n > 1 ? `${n} bottles` : 'a bottle'}`, how: 'take', act: () => { let k = 0; while (k < n && pack.count('bottle') && pack.room('water') && dips(butt, 1)) { pack.take('bottle'); pack.add({ id: 'water', n: 1 }); k++; } rainDrawn.update(player); if (!k) return 'Your pack is full'; noise('water'); return `Filled ${k > 1 ? `${k} bottles` : 'a bottle'}. It is safe to drink`; } });
      if (!butt.tight && pack.count('pitch')) list.push({ say: 'seal it with pitch', how: 'put', act: () => { if (!pack.take('pitch')) return ''; butt.tight = true; noise('pick'); return `Sealed. It holds ${RAIN.holds} bottles now`; } });
      if (had) list.push({ say: 'pour it out', act: () => { delete butt.rain; rainDrawn.update(player); noise('water'); return 'It is empty now, and light enough to carry'; } });
      return yours({ is: 'thing', p: butt }, list, `. ${rainGauge(butt, standsAt(butt))}`);
    }
    const box_ = sees(facedBox(ownBoxes().filter((p) => Math.abs(p.y - player.y) < 1.2), player)); if (box_) { const { list, also, last } = boxUses(box_.soil); return yours({ is: 'thing', p: box_ }, list, also, last); }
    const waits_ = siteHere(false); if (waits_) return waits_;
    const snare_ = sees(placed_.find((p) => p.trap && Math.hypot(p.x - player.x, p.z - player.z) < 1.6 && Math.abs(p.y - player.y) < 1.2) ?? null);
    if (snare_) {
      const t = snare_.trap!, list: Choice[] = [], redraw = () => snaresDrawn.show(placed_), ends = (said: string) => { if (sprung(t)) { redraw(); return said; } built!.takeAway(snare_); redraw(); return `${said}. The rope is worn through, so that was its last one`; };
      if (t.is === 'rabbit') list.push({ say: 'take the rabbit', how: 'take', act: () => { if (t.is !== 'rabbit') return ''; if (!pack.room('hare')) return 'Four is all that hangs on your pack'; pack.add({ id: 'hare', n: 1 }); did('hunt'); sounds.scuff(); return ends('It hangs off the side of your pack. Skin it at a fire or a table'); } });
      if (t.is === 'bad') list.push({ say: 'take it out and throw it away', how: 'take', act: () => { if (t.is !== 'bad') return ''; sounds.scuff(); return ends('Gone'); } });
      if (t.is === 'robbed' && t.n >= SNARE.wears) list.push({ say: 'pull it up', how: 'take', act: () => ends('Gone') });
      else if (t.is === 'robbed' || t.is === 'loose') list.push({ say: 'set the snare again', how: 'put', act: () => { setAgain(t); redraw(); sounds.scuff(); return trapText(t, oddsAt(snare_, rabbits_)); } });
      return yours({ is: 'thing', p: snare_ }, list, `. ${trapText(t, oddsAt(snare_, rabbits_))}`);
    }
    const rack_ = sees(placed_.find((p) => p.id === 'drying_rack' && Math.hypot(p.x - player.x, p.z - player.z) < 1.9 && Math.abs(p.y - player.y) < 1.2) ?? null);
    if (rack_) {
      const list: Choice[] = [], ready = readyOn(rack_), down_ = (all: boolean) => () => { const got = offRack(rack_, pack, all); racksDrawn.update(player); if (!got.length) return 'Your pack is full'; sounds.scuff(); return `Took: ${got.map(told).join(', ')}`; };
      if (ready) list.push({ say: `take down what is dry (${ready})`, how: 'take', act: down_(false) });
      if (roomOnRack(rack_)) for (const id of DRY_IDS) { const n = Math.min(roomOnRack(rack_), pack.count(id)); if (n) list.push({ say: hangSays(id, n), how: 'put', act: () => { const k = hang(rack_, id, pack); racksDrawn.update(player); if (!k) return ''; sounds.scuff(); return rackText(rack_, fireAt(rack_)); } }); }
      if (rack_.dry?.some((h) => !isDone(h))) list.push({ say: 'take everything down', how: 'take', act: down_(true) });
      return yours({ is: 'thing', p: rack_ }, list, `. ${rackText(rack_, fireAt(rack_))}`);
    }
    if (own || campAt('bedroll', player, 1.3) || bedNear(rooms, player) || cotBy(placed_, player)) {
      const no_ = tooNear(); if (no_) return { hint: cannotRest(no_) };
      if (raid.on) return { hint: 'You cannot sleep through this' };
      const big = raid.waits(land.clock.hours);
      if (two() && !big && sleepy(land.clock.hour)) { const roll = own ?? ((c) => c && { ...inCamp(c, c.parts.find((q) => q.what === 'bedroll')!.x, c.parts.find((q) => q.what === 'bedroll')!.z), yaw: c.yaw })(campAt('bedroll', player, 1.3)); return { hint: bedSays({ me: false, them: theyLie(), name: NAME, key, safe: tonight() }), now: true, act: () => lieDown(roll ? { x: roll.x, z: roll.z, y: floorAt(roll.x, roll.z, player.y + 0.4) - 0.1, yaw: roll.yaw } : bedSeat()) }; }
      const edge = own || campAt('bedroll', player, 1.3) ? null : bedside();
      if (edge) { const save_ = big || !sleepy(land.clock.hour), first: Choice = save_ ? { say: savesAs(), act: () => { const kept = save(); if (!kept && !together) return ''; sounds.scuff(); return `${kept ? 'Saved. ' : ''}You will wake up here`; } } : { say: 'sleep until morning and save', act: () => { asleep = 1.8; $('sleep').classList.add('on'); return ''; } };
        const cot = cotBy(placed_, player), uses = [first, { say: 'sit on the bed', act: () => { edge(); return ''; } }], also = big ? '. No sleep tonight: the horde is coming' : save_ ? '' : `. ${tonight()}`; return cot ? yours({ is: 'thing', p: cot }, uses, also) : oneOf({ key: `bed ${save_}`, list: uses, also }); }
      const lies = (say: string, act: () => string, also: string): Chore => (own ? yours({ is: 'roll', p: own }, [{ say, act }], also) : { hint: `${key} to ${say}${also}`, act: () => { const said = act(); if (said) say2(said); } });
      if (big || !sleepy(land.clock.hour)) return lies(savesAs(), () => { const kept = save(); if (!kept && (!together || raid.on)) return ''; sounds.scuff(); return `${kept ? 'Saved. ' : ''}You will wake up here`; }, big ? '. No sleep tonight: the horde is coming' : '');
      return lies('sleep until morning and save', () => { asleep = 1.8; $('sleep').classList.add('on'); return ''; }, `. ${tonight()}`);
    }
    if (mine_() && spotBy(insides, player)) return { hint: `${key} to open your storage`, act: () => openUp('house') };
    const sit_ = seatHere(); if (sit_?.mine) return yours({ is: 'thing', p: sit_.mine }, [{ say: sit_.say, now: true, act: sit_.act }]); if (sit_) return { hint: `${key} to ${sit_.say}`, now: true, act: () => { sit_.act(); } };
    const face = pointedAt(placed_.filter((p) => furn(p.id).does === 'clock'), eye_(), ahead_(), 3.5); if (face && (cast(eye_(), ahead_(), face.t, world)?.distance ?? Infinity) > face.t - 0.14) return ((c) => ({ ...c, hint: `The clock says ${clockText(land.clock.hour)}${c.act ? `. ${c.hint}` : ''}` }))(yours({ is: 'thing', p: face.p }, []));
    const mine__ = built!.on ? null : mover.at(); if (mine__) return yours(mine__, []);
    const w_ = wildBy(wild.all, player); if (w_ && (player.pitch < 0.35)) return pack.room(WILD[w_.what].id) ? { hint: `${key} to ${WILD[w_.what].say}`, act: () => forage(w_) } : { hint: 'Your pack is full' };
    const wet = atWater(); if (wet) return wet; const trunk = trunkBy(); if (trunk) return { hint: `${key} to cut it up. ${trunk.logs ? `${trunk.logs} log${trunk.logs > 1 ? 's' : ''} in it` : 'Only branches in it'}`, act: () => cutUp(trunk) }; const stump_ = stumpHere(); if (stump_) return { hint: stump_ };
    const apart_ = apartHint(); if (apart_) return apart_;
    if (deckAt(player.x, player.z, player.y) > -Infinity || insideAt(player.x, player.z)) return null;
    const tree = valley.trunksNear(player.x, player.z, 1.1).find((t) => t.top === Infinity && !bareNow(t) && facing(player, t, 4) !== null);
    const tips_ = tree && tree.r <= FIR.young && trees_.all(tree.x, tree.z, 0.5).some((t) => t.kind === 'pine') && pack.room('firTips') ? `tips:${plant_(tree)}` : null; // the soft ends of a young one, as long as they are in reach
    if (tree && tips_ && (picked.get(tips_) ?? 0) <= land.clock.hours) return oneOf({ key: tips_, list: [...(pack.room('branch') ? [{ say: 'gather branches', act: () => { gather('branch', axeIn(pack) ? BY_HATCHET : BY_HAND, tree); return ''; } }] : []), { say: 'pick fir tips', act: () => { const got = FIR.tips - pack.add({ id: 'firTips', n: FIR.tips }); if (!got) return 'Your pack is full'; picked.set(tips_, land.clock.hours + FIR.back); noise('pick'); return `Picked: ${told({ id: 'firTips', n: got })}. Good for tea`; } }], also: isAxe(arms.id) ? `. ${keyFor('fire')} to cut it down` : axeIn(pack) ? `. ${keyFor('melee')} for your ${ITEMS[axeIn(pack)!].name.toLowerCase()}` : '' });
    if (tree && pack.room('branch')) return { hint: `${key} to gather branches${isAxe(arms.id) ? `. ${keyFor('fire')} to cut it down` : axeIn(pack) ? `. ${keyFor('melee')} for your ${ITEMS[axeIn(pack)!].name.toLowerCase()}` : ''}`, act: () => gather('branch', axeIn(pack) ? BY_HATCHET : BY_HAND, tree) };
    if (!tree && valley.trunksNear(player.x, player.z, 1.1).some((t) => t.top === Infinity && bareNow(t) && facing(player, t, 4) !== null)) return { hint: 'No loose branches left on this one' };
    const stone = stony(); if (stone) return stone;
    const fruit = player.pitch < -0.15 && pack.room('berries') ? soft(player, (b) => !bears(b.kind, b) || (picked.get(berryKey(b)) ?? 0) > now, 1.7) : null; if (fruit) return { hint: `${key} to pick berries`, act: () => pluck(fruit) };
    const bush = player.pitch < -0.4 && pack.room('fiber') ? soft(player, bareNow) : null; // you have to look down at it
    if (bush) return { hint: `${key} to pull plant fiber`, act: () => gather('fiber', FIBER, bush) };
    return null;
  };
  /** What is still to do before you sleep here, and what sleeping here would make of this house. */
  const tonight = () => { const s = within({ x: player.x, y: player.y + 0.5, z: player.z }); return bedLine(danger(), s && waysIn.get(s)!, !!s && !homes.has(homeKey(s)) && allShut(waysIn.get(s)!)); };
  /** How likely the dead are to wake somebody who sleeps here. */
  const dangerAt = (p: Vec) => { const at = { x: p.x, y: p.y + 0.5, z: p.z }, s = within(at), room = s ? null : built!.siege.roomAt(at), r = risk(s && waysIn.get(s)!, nightOf(land.clock.hours), !!rollBy(rolls, p)?.cans, room ? built!.siege.keeps(room) : null); return r >= 1 ? 1 : Math.min(0.95, r * hard().wake); }, danger = () => dangerAt(player);
  /** Behind shut doors? */
  const shutAt = (p: Vec) => { const at = { x: p.x, y: p.y + 0.5, z: p.z }; return dangerAt(p) < 1 && (!!within(at) || !!built!.siege.roomAt(at)); };
  /** Your bed, and the one of whoever plays with you once they lie in it. */
  const beds_ = (): Vec[] => [player, ...(theyLie() ? [together!.theirs()!.s] : [])];
  /** What is too close to sleep, if anything is. */
  const tooBy = (at: BedAt[]) => restless(at, horde.all.flatMap((k) => (k.here && k.mind.state !== 'dead' ? [{ at: k.walker, mad: k.mind.state !== 'wander' }] : [])), herds.animals.flatMap((d) => (d.state === 'dead' ? [] : [{ kind: d.kind, at: d, mad: angry(d.state) }]))), tooNear = () => tooBy(beds_().map((p) => ({ at: p, shut: shutAt(p) })));
  let woken = { night: 0, times: 0 };
  /** Something got you up in the middle of the night: so many hours slept, and what you see and hear of it. */
  const upAt = (slept: number, what: Kind | 'cans' | null) => { const in_ = shutAt(player);
    woken.times++; if (!wound.open) health = Math.min(100, health + slept * 9); needs.napped(slept); growing(true);
    if (what === 'cans') { sounds.rattle(0.8); sign('The cans woke you'); say2('Something is coming, but it is still a way off'); } else if (what) { sounds.groan(1); sounds.crack(0.5); sign(`A ${what} woke you`); say2(in_ ? 'It is nosing about outside. Stay in until it has gone' : 'It is right there. Back away from it, slowly'); } else { sounds.pound(0.8); sign('Something is outside'); }
  };
  /** The bear or boar that would come by this bed tonight, and how likely it does. */
  const prowler = (p: Vec) => herds.animals.flatMap((d) => (d.state === 'dead' ? [] : [{ d, k: visits(d.kind, herds.fromHome(d, p), shutAt(p)) * hard().wake }])).reduce<{ d: Animal; k: number } | null>((a, b) => (b.k > (a?.k ?? 0) ? b : a), null);
  /** Something wakes you before morning: it is dark, and they are outside. With two of you, both of you. */
  const startled = (): boolean => {
    const night = nightOf(land.clock.hours), { hour } = land.clock; if (woken.night !== night) woken = { night, times: 0 };
    const beds = beds_().map((p) => ({ p, by: prowler(p) })), up = wakes(hour, woken.times, beds.map(({ p, by }) => ({ risk: tools.dead === 0 ? 0 : dangerAt(p), beast: by?.k ?? 0 })), Math.random); if (!up) return false;
    const { p, by } = beds[up.bed], beast = up.by === 'beast' ? by!.d : null; if (beast && !herds.visit(beast, p, (x, z) => !within({ x, y: p.y + 0.5, z }) && !built!.siege.roomAt({ x, y: p.y + 0.5, z }), shutAt(p) ? INSIDE : 0)) return false;
    land.setHour((hour + up.slept) % 24); meet(); horde.begin(you); if (beast) { upAt(up.slept, beast.kind); return true; }
    const roll = rollBy(rolls, p), cans = !!roll?.cans; horde.come(p === player ? you : mateNow() ?? you, Math.min(5, 2 + Math.floor(night / 2)), cans ? 24 : 9); if (cans) camping.rattle(roll!); upAt(up.slept, cans ? 'cans' : null); return true;
  };
  const dozes = (dt: number): 'yes' | 'no' => {
    const d = (dozing ??= { from: land.clock.hours, wait: PATIENCE, cut: false }), says = heardOf(d.from, land.clock.hours);
    if (says === 'waits') { if ((d.wait -= dt) > 0) return 'yes'; asleep = 0; dozing = null; awake_ = LULL; return 'no'; } // the other one is still up
    if (says === 'woken' && !d.cut) { d.cut = true; asleep = 1.4; } return 'no'; // a moment more, until you know who is out there
  };
  /** Dark, then morning: the hours go by for you, the gardens and everything else. */
  const sleeping = (dt: number) => {
    awake_ = Math.max(0, awake_ - dt); if (abed_ && !asleep && !awake_ && !raid.on && both({ me: true, them: theyLie() }) && !tooNear()) { asleep = 1.8; dozing = null; $('sleep').classList.add('on'); } // both of you lie down: the night goes by for both
    if (!asleep) return; const pair = two(), second = pair && !hour_ && second_(); if (!second) dozing = null;
    const was = asleep; asleep = Math.max(0, asleep - dt); if (second && was > 0.9) { if (dozes(dt) === 'yes') { asleep = Math.max(asleep, 0.91); return; } if (!asleep) { $('sleep').classList.remove('on'); return; } }
    if (hour_) { // the food on the fire, the garden and the day go on without you
      if (was > 0.9 && asleep <= 0.9) { hour_ = false; $('sleep').classList.remove('on'); for (const d of dishes) if (hot(d)) cook(d, 3600); land.setHour((land.clock.hour + 1) % 24); needs.napped(1); if (wound.mends(needs.mends) > 0) health = Math.min(100, health + 10); growing(); say2(`An hour goes by. It is ${clockText(land.clock.hour)}`); asleep = 0; }
      return;
    }
    if (was > 0.9 && asleep <= 0.9 && second && dozing?.cut) { const night = nightOf(land.clock.hours); if (woken.night !== night) woken = { night, times: 0 }; upAt(land.clock.hours - dozing.from, prowls(beds_(), herds.animals) ?? (rollBy(rolls, player)?.cans ? 'cans' : null)); dozing = null; }
    else if (was > 0.9 && asleep <= 0.9 && (second || !startled())) { dozing = null; for (const d of dishes) if (hot(d)) cook(d, 3600); lived('night'); way_.reset(); if (!pair || sleepy(land.clock.hour)) land.setHour(MORNING); /* the other one's morning may be here already */ if (!wound.open) health = 100; const on_ = onWhat(); needs.slept(redLeft(on_)); growing(true); const cosy = cosyHere().size, rested = on_ === 'bed' ? restedFor(cosy) : 0; needs.rested = rested; const s = within({ x: player.x, y: player.y + 0.5, z: player.z }), won = s !== null && moveIn(homes, s, waysIn.get(s)!), kept = on_ === 'ground' ? !together && (checkpoint(true), true) : save(); meet(); horde.begin(you); sign(won ? `${homeName(s)} now` : `Day ${day()}${kept ? '. Saved' : ''}`); const next = warning(nightOf(land.clock.hours)); if (won) say2(`Its cupboards keep your things now, even if you die${next ? `. ${next}` : ''}`); else if (next) say2(next); else if (wound.open) say2('That wound is no better. Somebody has to see to it'); else if (on_ !== 'bed') say2(SLEPT[on_]); else if (cosy > 2) say2(`You slept well. Rested for ${rested} hours: you run longer and heal faster`); }
    if (asleep <= 0.9) $('sleep').classList.remove('on'); if (abed_ && !asleep) getUp();
  };
  /** What the hand does for this. A felled trunk takes the hatchet, if you have it. */
  const handsFor = (c: Chore): { how: Deed; item?: ItemId } => { const d = deedFor(c.hint), how = c.how ?? d.how; if (how === 'slice') return { how, item: 'knife' }; if (how !== 'chop') return how === d.how ? d : { how }; return { how: axeIn(pack) && arms.reloading === null ? how : 'yank' }; };
  const packed = () => pack.stacks.map((s) => ({ ...s }));
  /** What you look at near enough to get a hand on: a wall, a shelf, or the ground. */
  const graspAt_ = (far = 2.6): Vec | null => { const e = eye_(), a = ahead_(), hit = cast(e, a, far, world)?.distance ?? Infinity; for (let t = 0.25; t <= far; t += 0.05) { const p = { x: e.x + a.x * t, y: e.y + a.y * t, z: e.z + a.z * t }; if (t >= hit || p.y <= floorAt(p.x, p.z, player.y + 0.4) + 0.03) return p; } return null; }, toHand = (c: Chore, how: Deed) => (doing(how).meets ? c.at ?? graspAt_() : null);
  /** Something at your hands: what takes a moment waits for the hand, the rest is done at once and the hand shows it. */
  const perform = (c: Chore) => {
    const { how, item } = handsFor(c); if (doing(how).does && !c.now) { bed_ = null; place_ = null; chore_ = c; using.start('search', how, item, c.long, toHand(c, how)); return; }
    const had = packed(), to = toHand(c, how); c.act!(); if (playing() && !ride && !using.now) using.touch(how, gained(had, pack.stacks) ?? item, to);
  };
  const search = () => { if (line) return pullIn(); if (ride?.wiring || !free() || using.now) return; const now = handy(); if (now) { if (now.act) perform(now); return; } bed_ = bed(); if (bed_) { const job = jobAt(bed_); if (job === 'wait' || (job === 'plant' && !seed())) bed_ = null; else using.start('search', job === 'plant' ? 'sow' : job === 'water' ? 'pour' : 'take', job === 'water' ? 'water' : undefined); return; }
    chore_ = corpse() || spot() ? null : chore(); if (chore_?.now) { const { act } = chore_; chore_ = null; act!(); return; } if (chore_) { if (chore_.act) { const { how, item } = handsFor(chore_); using.start(chore_.with ?? 'search', how, item, chore_.long, toHand(chore_, how)); } else chore_ = null; return; } place_ = corpse() ? null : spot(); if (place_ || corpse()) { using.start('search', place_ && !('camp' in place_) ? 'drawer' : 'rummage'); unlid(place_); } };
  /** Does a tap on the key do anything here? */
  const taps = () => !!line || !!handy()?.act || !!bed() || !!corpse() || !!spot() || !!chore()?.act;
  /** The key for whatever you need most, or for just one kind of it. */
  const serve = (id: ItemId, mix?: string) => { remedy = id; made_ = (mix ?? pack.stacks.find((s) => s.id === id)?.mix); at_ = 0; if (using.start(useFor(id)) && MEALS[id]?.fizz) sounds.fizz(); };
  const patch = (only?: 'eat' | 'medicine') => {
    if (!free() || using.now) return;
    if (carry) return say2(`Set the ${NATURE[carry.kind].name} down first`);
    const at = { health: only === 'eat' ? 100 : health, food: needs.food, water: needs.water }, fed = Math.min(at.food, at.water) > 92;
    remedy = only === 'medicine' ? (needs.sick && pack.count('pills') ? 'pills' : health < 100 ? dose(pack, health, wound.open) : null) : only === 'eat' && !fed ? snack(pack, at) : pack.useful(at);
    if (!remedy) return say2((only === 'medicine' || fed) && at.health >= 100 ? 'You need nothing right now' : 'Nothing in your pack for that');
    serve(remedy);
  };
  /** Kitchens looked through for a card. */
  const searched_ = new Set(looked.keys());
  let dry_ = 0, nil_ = 0; // places with nothing of worth in a row, and with the ones you searched for nothing
  const found = () => {
    if (bed_) return tended();
    if (chore_) { const { act } = chore_; chore_ = null; act?.(); return; } // it may start the next one
    const one = place_ ? null : horde.fallen(player, 1.9);
    if (!one && !place_) return;
    const kitchen = !one && 'spot' in place_! && (place_.spot === 'cupboard' || place_.spot === 'fridge') && !searched_.has(called(place_)), card = kitchen ? cardIn(recipes_, bare_, Math.random) : null; if (kitchen) { searched_.add(called(place_!)); bare_ = card ? 0 : bare_ + 1; } if (card) recipes_.add(card);
    const fresh = !one && !looked.has(called(place_!)), had = one ? one.holds! : inIt(place_!), got = fresh && !ofWorth(had) && !card && dry_ >= DRY ? pockets.sure(place_!.spot!, pack.short(arms.loaded(4)), noFood(), goodsAt(place_!)) : had, left = got.map((s) => ({ ...s, n: pack.add(s) })).filter((s) => s.n > 0); // what does not fit stays on the body
    if (one) { horde.left(one, left); if (left.length) over_.add(one); } else { looked.set(called(place_!), left); unlid(place_); }
    if (fresh) dry_ = ofWorth(got) || card ? 0 : dry_ + 1; if (fresh || one) { nil_ = got.length || card ? 0 : nil_ + 1; if (nil_ >= 3) moment('empty', { n: nil_ }); }
    if (left.length) moment('full', clutter()); else if (got.some((s) => ['gun', 'mod'].includes(ITEMS[s.id].kind) || s.id === 'kit' || s.id === 'generator')) { moment('find'); const best = got.find((s) => ITEMS[s.id].kind === 'gun' || s.id === 'kit' || s.id === 'generator'); if (best) lived('find', { what: ITEMS[best.id].name.toLowerCase() }); }
    sounds.scuff(); if (got.length || card) did('search');
    if (card) return say2(`Found: a recipe for ${DISHES[card].name.toLowerCase()}${got.length && !(left.length === got.length && left.every((s, i) => s.n === got[i].n)) ? `, ${got.map(told).join(', ')}` : ''}. Your recipes are on the Crafting tab`);
    const took = got.map((s) => ({ ...s, n: s.n - (left.find((l) => l.id === s.id)?.n ?? 0) })).filter((s) => s.n > 0);
    if (got.length && !took.length && leftHere()) { told_ = 0; return; } // what you could leave for it stands there at once, instead of behind "Your pack is full"
    say2(!got.length ? (one ? 'Nothing on this one' : fresh ? bareText(place_ as Block) : 'Nothing left here') : !took.length ? 'Your pack is full' : `Found: ${took.map(told).join(', ')}${left.length ? `. No room for: ${left.map(told).join(', ')}` : ''}`);
  };
  const patched = () => { if (remedy === 'cloth') { if (pack.spend('cloth', STRIPS)) { health = Math.min(100, health + STRIP_HEALS); wound.shut(); say2('Tied cloth round it. It will hold'); } remedy = null; return; } if (remedy && pack.take(remedy, made_)) { if (item(remedy).heals) wound.shut(); if (remedy === 'pills' || remedy === 'kit') { needs.sick = 0; heaves_ = null; } if (remedy === 'firTea') needs.sick = Math.max(0, needs.sick - FIR.eases); if (item(remedy).ills) { needs.sick = Math.max(needs.sick, item(remedy).ills!); heaves_ = land.clock.hours + FIRST_HEAVE; } health = Math.min(100, health + (item(remedy).heals ?? 0)); needs.take(item(remedy)); const good = goodsOf(remedy, made_); for (const g of good) needs.good(g); const rest = leaves(remedy), all = !rest || take([{ id: rest, n: 1 }]); say2(`${!eaten(remedy) ? 'Used' : (item(remedy).wets ?? 0) > (item(remedy).feeds ?? 0) ? 'Drank' : 'Ate'}: ${called_({ id: remedy, mix: made_ })}${good.length ? `. ${goodsText(good)}` : ''}${all ? '' : '. The empty can is at your feet'}`); } remedy = null; };
  /** Picked in your pack: back in the game, and it is in your hands. */
  const useOne = (s: Stack): string => {
    const { id } = s;
    if (canPutDown(id)) { const no = ready_() ?? (using.now || sat || !free() ? 'Not now' : null); if (no) return no; const had = pack.count(id), said = mover.begin(s); if (said && pack.count(id) === had) return said; enter(); if (said) say2(said); return ''; }
    const it = item(id), blade = pack.blades().find((b) => b === id);
    const longGun = id === 'pump' || id === 'rifle' ? id : undefined; if (blade ?? longGun) { if (arms.reloading !== null) return 'Not while you reload'; arms.id = (blade ?? longGun)!; enter(); return ''; }
    if (id === 'bait') { if (carry || ride) return 'Not now'; const said = layBait(); if (said) say2(said); enter(); return ''; }
    if (!it.heals && !it.feeds && !it.wets) return about({ id, n: 1 }, { eat: keyFor('eat'), medicine: keyFor('medicine') });
    if (!free() || using.now) return 'Not now'; if (carry) return `Set the ${NATURE[carry.kind].name} down first`;
    if (it.heals && !it.feeds && !it.wets && health >= 100 && !needs.sick) return 'You are not hurt'; if (!it.heals && !(it.feeds && needs.food < 98) && !(it.wets && needs.water < 98)) return it.feeds ? 'You are not hungry' : 'You are not thirsty';
    enter(); serve(id, s.mix ?? ''); return '';
  };
  /** A workbench, a table, a desk or a counter at your hands. */
  const benchHere = () => spotBy(rooms, player, 1.4, (b) => (b.what === 'bench' && b.y1 > 0.8) || (b.what === 'table' && b.y1 - b.y0 >= 0.6) || b.what === 'desk' || b.what === 'counter') !== null || campAt('table_rustic', player, 1.6) !== null || placed_.some((p) => (p.id === 'craft_table' || furn(p.id).tops?.some((y) => y > 0.6 && y < 1.1)) && Math.hypot(p.x - player.x, p.z - player.z) < 1.5);
  /** Picked on the weapons tab: back in the game, and in a moment the part is on, or off (`null`). Until then nothing changes. */
  const refit = (id: HeldId, slot: Slot, part: ModId | null): string => {
    const was = rack.on[id][slot], bench = benchFor(was, part), no = rack.stops(id, slot, part, pack, arms.ammo); if (no) return no;
    if (carry) return `Set the ${NATURE[carry.kind].name} down first`; if (ride) return 'Get out first'; if (!free() || using.now || line || asleep) return 'Not now'; if (bench && !benchHere()) return 'You need a workbench or a table for this';
    enter(); built!.close(); stow(); arms.id = id; remedy = bed_ = place_ = null; worksAt.x = player.x; worksAt.z = player.z; sounds.scuff();
    chore_ = { hint: '', act: () => { const no = rack.fit(id, slot, part, pack, arms.ammo); if (no) return say2(no); if (isGun(id)) sounds.reloadIn(); else sounds.scuff(); say2(part ? `${onName(part)}, on your ${weaponName(id).toLowerCase()}` : `${onName(was!)} is off${PARTS[was!].stays ? '' : ', and in your pack'}`); } };
    using.start(bench ? 'bench' : 'fit'); return '';
  };
  const worksAt = { x: 0, z: 0 };
  const tend = (b: Bed, key: string) => {
    const job = jobAt(b, !!pack.count('fertilizer')), crop = seed(), other = pack.seeds().length > 1 ? `. ${keyFor('swap')} for other seeds` : '';
    if (job === 'plant') return crop ? `${key} to plant ${CROPS[crop].name}${other}` : 'Empty planter. You need seeds';
    const { name } = CROPS[b.crop!];
    return job === 'pick' ? `${key} to pick the ${name}` : job === 'water' ? `${key} to water the ${name}` : job === 'feed' ? `${key} to dig in the fertilizer. The ${name} will grow faster` : `${name[0].toUpperCase()}${name.slice(1)}, about ${hoursLeft(b)} hours to go`;
  };
  /** Sick: now and then it all comes up again. `heaves_`: when, and `bent_`: how long you are bent over by it (s). */
  let heaves_: number | null = needs.sick > 0 ? land.clock.hours + 1 : null, shape_ = shapeOf(needs.fit);
  const ailing = (dt: number) => {
    bent_ = Math.max(0, bent_ - dt); if (!needs.sick) { heaves_ = null; return; } if (heaves_ === null) heaves_ = land.clock.hours + FIRST_HEAVE; if (land.clock.hours < heaves_ || down || asleep || ride || fly || tools.safe) return;
    heaves_ = land.clock.hours + heavesIn(Math.random()); bent_ = 1.9; needs.heave(); using.stop(); getUp(); sounds.retch(); shake(0.25, 0.4, 300); say2(`You throw up. ${pack.count('pills') ? `${keyFor('medicine')} for the painkillers` : 'Drink something, and find some painkillers'}`);
  };
  /** Food goes bad by the hour. A fridge with power nearby keeps it much longer. */
  const coldAt = (p: Pt) => !!power.g?.on && Math.hypot(p.x - power.g.x, p.z - power.g.z) < POWERED, warned = new Set<string>();
  let aged_ = land.clock.hours;
  const spoiling = () => {
    const now = land.clock.hours, went = now - aged_; aged_ = now; const gone = age(pack.stacks, now, went), soon = soonBad(pack.stacks, now).filter((k) => !warned.has(`${k.id}${Math.round(k.by!)}`));
    for (const f of [friend.mind.pack, ...boxes.map((b) => b.pack), ...placed_.flatMap(packsOf)]) age(f.stacks, now, went);
    for (const [k, h] of homes) { const f = [...roomOf_].find(([, q]) => homeKey(q) === k); age(h.stacks, now, went, !!f && coldAt(f[1].at((f[0].x0 + f[0].x1) / 2, (f[0].d0 + f[0].d1) / 2))); }
    for (const b of [...bags]) { age(b.stacks, now, went); if (!b.stacks.length) bags.splice(bags.indexOf(b), 1); } bagsDrawn.show(bags); for (const k of soon) warned.add(`${k.id}${Math.round(k.by!)}`);
    if (gone.length) say2(`${foods(gone)[0].toUpperCase()}${foods(gone).slice(1)} went bad. You threw it out`); else if (soon.length) say2(`Use it soon, or it goes bad: ${foods(soon)}`);
    const is = shapeOf(needs.fit); if (is !== shape_) { say2(shapeText(shape_, is)); shape_ = is; }
  };
  let grew_ = -1;
  /** The days wear on boards and on what you built. A stocked workbench keeps that off its home. */
  const weathering = (days: number) => {
    for (const w of ageing(ways.filter((w) => !homes_.covered.has(w)), days)) waysDrawn.show(w); const did = homes_.pass(days, !together || together.room.first); if (!did) return;
    for (const [w, d] of did.bare) for (const q of ageing([w], d)) waysDrawn.show(q); if (did.hurt.length) built!.weather(did.hurt);
  };
  const growing = (slept = false) => { const now = land.clock.hours; for (const b of beds) pass(b, now - hours); for (const p of ownBoxes()) pass(p.soil, now - hours); weathering((now - hours) / 24); needs.pace = firstDay(now); if (needs.pass((now - hours) * hard().needs, slept)) say2('The sugar is gone, and you feel it'); hours = now; if (Math.floor(now) !== grew_) { grew_ = Math.floor(now); regrow(); spoiling(); } for (const [c, until] of lit) if (now > until) { lit.delete(c); camps.burn(c, false); } };
  /** Your clock was set to somebody else's: the hours in between never happened to you, so they cost no food, water or sleep. */
  const caughtUp = () => { hours = aged_ = power.hours = land.clock.hours; growing(); };
  /** Nights until the horde, and none tonight once you got through it. */
  const eve = () => { const n = nightOf(land.clock.hours); return until(n) || (n <= raid.stood ? 5 : 0); };
  const boarded = () => Math.max(0, ...[...waysIn.values()].map((all) => all.reduce((n, w) => n + w.boards, 0)));
  let fresh = !!saved;
  /** The next thing there is to do. What you can see for yourself is done counts, however it came about. */
  const aim = () => {
    const seen: [GoalId, () => boolean][] = [['fire', () => fires.length > 0], ['bedroll', () => rolls.length > 0 || placed_.some((p) => p.id === 'tent')], ['hammer', () => pack.count('hammer') > 0], ['boards', () => boarded() >= 4], ['house', () => homes.size > 0], ['table', () => placed_.some((p) => p.id === 'craft_table')], ['box', () => holding().length > 0], ['rod', () => pack.count('rod') > 0], ['build', () => built!.all.some((p) => !p.town)]];
    for (const [g, so] of seen) if (!done_.has(g) && so()) { if (fresh) done_.add(g); else did(g); } fresh = false; // what the save shows was done already is not news
    for (const g of forHordes(hordes)) did(g);
    const g = nextGoal(done_, homes.size ? ['bedroll'] : []); if (!g) return { title: 'Hold out', more: `Night ${nightOf(land.clock.hours)}. Hordes survived: ${hordes}` };
    const { title, more } = GOALS[g], n = eve(), axe = axes.find((c) => (looked.get(called(c.place)) ?? c.place.sure!).some((s) => s.id === 'hatchet')); if (g === 'hammer' && HERE !== 'concrete') return { title, more: `Back in ${TOWNS.concrete.name}, by the old bridge` };
    const near = (all: readonly { x: number; z: number }[]) => [...all].sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0];
    if (g === 'hammer' && near_) return { title, more: `${more}, ${whereTo(player, heart(near_))}` };
    if (g === 'search' && near_ && HERE === 'concrete') return { title, more: `Search the house ${whereTo(player, heart(near_)).toLowerCase()}, or any car` };
    if (g === 'grow') { const ripe = near([...beds.filter((b) => jobAt(b) === 'pick'), ...ownBoxes().filter((p) => jobAt(p.soil) === 'pick')]); if (ripe) return { title, more: `Something is ripe ${whereTo(player, ripe)}` }; }
    return { title, more: g.startsWith('horde') ? (n ? `The next one comes in ${n} ${n === 1 ? 'night' : 'nights'}` : 'It comes tonight') : g === 'tree' && !axeIn(pack) ? `Make a stone axe on the Crafting tab${axe ? `, or find the hatchet at a camp, ${whereTo(player, axe.at)}` : ''}` : g === 'tree' ? 'Take out your axe and swing it at one' : g === 'boil' && pack.count('river') ? 'Boil your river water in your pot, at a camp’s fire, on a grate or on a stove' : more };
  };
  const goal = () => (down || asleep ? null : mateIs()?.down ? { title: `Help ${NAME} up`, more: `${Math.round(Math.hypot(apart.x - player.x, apart.z - player.z))} m away, ${Math.ceil(lies_)} seconds left` } : task(pack, { health, wound: wound.open, food: needs.food, water: needs.water, hour: land.clock.hour, loaded: arms.loaded(), camp: rolls.length > 0, bag: ((b) => b && whereTo(player, b))(lastBag(bags.filter((b) => !theirBags.has(b)))), house: mine_() ? '' : ((s) => s && whereTo(player, heart(s)))(nearestHome(homes, insides, player)), fort: { up: boarded(), eve: eve(), on: raid.on }, sick: needs.sick > 0, ...(theyLie() ? { waits: NAME } : {}), goal: aim() }, { eat: keyFor('eat'), medicine: keyFor('medicine'), make: keyFor('make') }));
  const readings = (dt: number) => {
    if (rising !== null && ((rising += dt) > 2.8 || (rising > 1.1 && player.speed > 0.6) || down)) rising = null;
    hud.show(true); const tip = hands.pad ? '' : [...(locked_() ? [] : [['build', 'Build']]), ['craft', 'Craft'], ['pack', 'Pack'], ['map', 'Map'], ['phone', 'Phone']].map(([a, t]) => `${keyFor(a as Action)}  ${t}`).join('     '); if ($('tips').textContent !== tip) $('tips').textContent = tip;
    const { food, water, energy, tired, winded } = needs, { hour } = land.clock;
    hud.update(dt, {
      yaw: player.yaw, x: player.x, y: player.y, z: player.z, health, wound: wound.open, energy, tired, winded, food, water, good: GOOD_IDS.filter((g) => needs[g] > 0).map((g) => `${GOODS[g].name} ${Math.ceil(needs[g])}h`).join('  '), day: day(), hour, horde: raid.on ? 0 : clockTo(land.clock.hours, raid.stood), bag: lastBag(bags.filter((b) => !theirBags.has(b))), house: mine_() ? null : ((s) => s && { ...heart(s), y: s.floor })(nearestHome(homes, insides, player)),
      slots: () => hotbar(pack, { held: arms.id, shotgun: arms.shotgun, blade: arms.blade, health, wound: wound.open, food, water, using: using.now && using.now.what !== 'search' && using.now.what !== 'cut' ? remedy : null }), keys: hands.pad ? ([ride ? 'melee' : 'swap', ride ? 'melee' : 'swap', 'melee', 'eat', 'medicine'] as const).map((a) => padName((ride ? settings.pad.truck : settings.pad.foot)[a]?.find(Boolean) ?? '', hands.sony, true)) : (['pistol', 'shotgun', 'melee', 'eat', 'medicine'] as const).map(keyFor),
      tips: ride && !ride.wiring && !fitting && !down && (ride.shown > 0 || ride.drive.still) ? { list: driving(!ride.own ? { gas: '', brake: '', steer: '', hand: '', light: '', view: keyFor('crouch'), out: keyFor('leanRight') } : { gas: hands.pad ? padName('RT', hands.sony) : keyFor('forward'), brake: hands.pad ? padName('LT', hands.sony) : keyFor('back'), steer: hands.pad ? 'Left stick' : `${keyFor('left')} ${keyFor('right')}`, hand: keyFor('jump'), view: keyFor('crouch'), light: keyFor('light').replace('D-pad down', '\u2193'), out: keyFor('leanRight') }) } : null,
      task: goal, friend: together ? (twin.object.visible || together.room.peer) && together.theirs() ? { x: apart.x, y: apart.y, z: apart.z, hurt: ((m) => !!m && (m.down || m.bad || m.health < 35))(mateIs()) } : null : friend.mind.met && !friend.away ? { x: friend.walker.x, y: friend.walker.y, z: friend.walker.z, hurt: friend.mind.down !== null || friend.mind.health < 35 } : null,
      rounds: ride ? `${Math.round(Math.abs(ride.drive.speed) * 2.237)} mph` : !isGun(arms.id) ? MELEE[arms.id].name : arms.reloading !== null && !GUNS[arms.id].each ? 'Reloading' : [arms.ammo[arms.id], arms.spare[arms.id]],
    });
  };
  /** There is something in front of you that you can do. */
  let canUse = false;
  const looting = (dt: number) => {
    talkOver(dt);
    told_ = Math.max(0, told_ - dt);
    if (talks_ > 0 && (talks_ -= dt) <= 0) talk.classList.remove('on');
    const now = fly || down || using.now || asleep ? null : handy(), cell = now?.act ? atHand()?.cell : undefined;
    { const by = cell === undefined || filming() ? null : nearest().by; truckViews.forEach((v, i) => v.bed.point(trucks[i] !== by ? null : carry ? 0 : cell || null)); }
    if (!told_ || line?.bite != null) { let todo: Chore | null = null; const key = keyFor('search'), body = now ? null : corpse(), here = now || body ? null : spot(), box = now || body || here ? null : bed(), idle = mover.on ? mover.hint() : fly ? `${keyFor('jump')} up, ${keyFor('crouch')} down, ${keyFor('run')} fast. Touch the ground to walk` : down || phone.out || built!.book ? '' : using.now ? (prying ? `The ${prying.strip.name}: ${inWords(prying.strip.gives)}` : '') : now ? (now.act ? orApart(now.hint) : now.hint) : body ? `${key} to search the ${body.life}` : here ? `${key} to search ${nameOf_(here)}` : box ? tend(box, key) : asleep ? '' : orApart((todo = chore())?.hint ?? '') || (player.pitch < -0.35 && horde.bare(player, 1.3) ? 'Nothing left on this one' : ''), text = line ? (line.bite !== null ? `Now! ${key} to pull it in` : `Watch the float. ${key} to take the line in`) : idle; putHint(hint, text); canUse = !!(now ? now.act : body || here || box || (todo as Chore | null)?.act); }
  };
  // the stragglers
  const barred_ = (x: number, z: number) => {
    const y = floorAt(x, z), land = valley.heightAt(x, z);
    return !valley.inside(x, z, 14) || built!.stand.edge(x, z) || push(x, z, 0.32, y, false) !== null || (y <= land && valley.waterDepthAt(x, z) > 0.8) || valley.trunksNear(x, z, 0.3).some((t) => t.top - land > 0.4);
  }, route = new Route(barred_);
  const clear = (a: Vec, b: Vec) => { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, L = Math.hypot(x, y, z) || 1; return !cast(a, { x: x / L, y: y / L, z: z / L }, L - 0.3, world); };
  /** From the test tools: how many of the dead, if not as usual, and whether anything can hurt you. */
  const tools: { dead: number | null; safe: boolean; /** They do not notice you. */ unseen: boolean; /** The clock stands still. */ still: boolean; /** The phone stays full. */ power: boolean } = { power: false, dead: null, safe: false, unseen: false, still: false };
  /** You died in this horde, so it does not count. */
  let fell_ = false;
  const wound = new Wound(saved?.wound), /** What hurt you has made it a bad one. */ torn = () => { if (wound.hit(health)) say2('That is a bad wound. It stays until somebody patches you up'); };
  let health = saved?.health ?? 100, calm = 0, down = 0, /** How far off a shot was heard just now (m). */ shotNow = 0;
  /** Seconds since you fell, and since you began to get up again, helped by the other player. */
  let lain = 0, rising: number | null = null, /** How long you have held the key to give up, and whether you let go of it since you fell. */ gives = 0, freed = false;
  let ended = ''; // what you died of, for the morning after
  const fell = (end: string) => { ended = end; down = lies(null, mateIs()); lain = gives = 0; freed = false; rising = null; sign(end); };
  /** On the ground, or not yet off it: nobody walks or is bitten there. */
  const low_ = () => down > 0 || (rising !== null && rising < 1.1);
  /** The other player did something for you. */
  const aidedBy = (aid: Aid) => {
    const to = aided({ health, bad: wound.open, down: down > 0 }, aid); if (!to) return; health = to.health; wound.open = to.bad; calm = 0; sounds.scuff();
    if ('up' in aid) { down = 0; rising = 0; stance.mode = 'stand'; needs.food = Math.max(5, needs.food); needs.water = Math.max(5, needs.water); say2(`${NAME} helped you up. That wound still needs a bandage, medicine or cloth`); } else say2(`${NAME} patched you up with: ${ITEMS[aid.with].name}`);
  };
  /** Behind a raised blade most of a blow stays out, while you have the strength. */
  const blocked = (from: Pt, bite: number, end: string): boolean => {
    if (!guarding || !stops(player, from)) return false;
    needs.spend(GUARD.costs); if (!tools.safe && !asleep) { health -= bite; calm = 0; torn(); } sounds.knock(); sounds.thump(); shake(0.4, 0.3, 120); if (!steady.matches) feel.jolt(-0.03, (Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.04);
    if (health <= 0 && !down) fell(end); return true;
  };
  const struck = (bite: number, end: string, /** Where it came from, if from anywhere. */ from?: Pt) => { if (from && !asleep) marks_.from(from); if (asleep || tools.safe) return; using.stop(); closeFit(); stow(); ride?.wiring?.stop(); health -= bite; calm = 0; torn(); getUp(); sounds.thump(); shake(0.75, 0.5, 200); feel.kick(-0.07, (Math.random() - 0.5) * 0.16); if (health <= 0 && !down) fell(end); };
  const you: You = { x: 0, y: 0, z: 0, eye: camera.position, facing: ahead, loud: 0, down: false };
  const standing = () => horde.all.filter((k) => k.here && k.mind.state !== 'dead').length;
  /** What the camera sees, and the room a body needs in it: a little more than its size, for the turn it makes before the next picture. */
  const view_ = new Frustum(), body_ = new Sphere(), sight_ = new Matrix4();
  /** How far off a shot of the other player's is heard, until the dead have heard it (m). */ let theirNoise = 0;
  const bitten = (from: Pt) => { const bite = biteFor(hard()); if (!ride && blocked(from, bite * GUARD.takes, 'They got you')) return horde.turnAway(from, player); if (!ride || Math.abs(ride.drive.speed) < 3) struck(bite, 'They got you', from); }; // through the window, if you let them
  bar.at('horde'); const horde = await createHorde({
    ...(together ? { size: MOST * 2, theirRoute: new Route(barred_, route), tell: (m) => together.tell(m) } : {}),
    meal: (at) => herds.fallen(at, SMELLS) ?? baits.filter((b) => Math.hypot(b.x - at.x, b.z - at.z) < SMELLS).sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z))[0] ?? null,
    ground: groundFor, under: groundFor(() => player, false), route, open: clear,
    many: () => tools.dead ?? (raid.on ? Math.min(MOST, raid.coming + standing()) : raid.stood === nightOf(land.clock.hours) ? 5 : crowdOn(land.clock.hour, day(), hard())),
    house: shelter, round: (w, from, to) => goRound((w as Way).s, from, to), bang: (w, at) => { if (w.piece) beaten(w.piece as Built, at); else banged(w as Way, at); },
    ways: (from, to) => { const s = [from, to].find((r) => waysIn.has(r as Inside)) as Inside | undefined; if (s && (s === from || !from)) return waysIn.get(s)!.map((way) => ({ way, out: s !== from, more: 0 })); return built!.siege.ways(from as Room | null, waysIn.has(to as Inside) ? null : to as Room | null); },
    props: (r) => (waysIn.has(r as Inside) ? [] : built!.siege.props(r as Room)), stairs: (a, b) => built!.stairs(a, b), raid: () => raid.on, came: (n) => raid.came(n), lost: (n) => raid.lost(n), seen: (x, y, z) => view_.intersectsSphere(body_.set(body_.center.set(x, y, z), 2.5)), dark: () => isNight(land.clock.hour), runners: () => Math.min(0.9, runners(land.clock.hour, day()) * hard().run), plenty: () => hard().finds * (raid.on ? 2 : 1), // those that come in a horde have more on them
   
    fits: (x, z) => (isNight(land.clock.hour) || PLOTS.some((q) => Math.hypot(q.p[0].x - x, q.p[0].z - z) < 38)) && !built!.stand.covers(x, z) && route.free(x, z),
    short: () => pack.short(arms.loaded(4)),
    bitten: (from, mate) => { if (mate && together) { const i = horde.all.findIndex((k) => k.walker === from); return together.bite(i, horde.all[i].g); } if (mate) { if (friend.mind.hurt(biteFor(hard()))) say2(`${NAME} is down. Help them up`); return; } bitten(from); },
    groan: (at) => { const d = Math.hypot(at.x - player.x, at.z - player.z); if (d < 45) sounds.groan(0.55 * (1 - d / 45) ** 2, ((at.x - player.x) * Math.cos(player.yaw) - (at.z - player.z) * Math.sin(player.yaw)) / (d + 1)); },
  });
  scene.add(horde.object);
  // your companion
  type Dead = (typeof horde.all)[number]; type Seen = { x: number; z: number; hunts: boolean; one: Dead };
  /** Pieces your companion could not get at, until when. */ let lacks_ = false; const skipped = new WeakMap<Built, number>();
  const seenBy = new Map<Dead, Seen>(), mate: You = { x: 0, y: 0, z: 0, eye: { x: 0, y: 0, z: 0 }, facing: { x: 0, y: 0, z: 0 }, loud: 0, down: false }; let left_ = 0;
  const friend = createFriend<Seen>(kept_, {
    ground: (who) => groundFor(who), route, figure: (g) => heroes[other(who)](g, gun.guns), open: clear,
    body: (what) => { const one = horde.all.find((k) => k === what); if (!one?.here || !one.doll || !one.holds || laden(friend.mind.pack)) return null; const { x, z } = one.doll.at('waist'), c = { what: one, at: { x, z }, stand: { x, z }, reach: 0.9 }; if (route.clear(friend.walker, c.stand)) return c; const by = goBy(friend.walker, c.stand, (a, b) => route.clear(a, b)); return by && { ...c, by }; },
    hit: ({ one }, from) => { const { x, y, z } = one.head, dx = x - from.x, dz = z - from.z, L = Math.hypot(dx, dz) || 1, { damage, push, shove } = mates(friend.mind.weapon); effects.body({ x, y: y - 0.25, z }); if (Math.hypot(player.x - from.x, player.z - from.z) < 30) sounds.cut(); if (horde.hurt({ one, head: false }, damage, from, { at: { x, y: y - 0.15, z }, d: { x: dx / L, y: 0.1, z: dz / L }, push }, shove)) friend.killed(one); },
    fires: () => burning_, taken: (p) => push(p.x, p.z, 0.25) !== null,
    hours: () => land.clock.hours,
    toBuild: (what) => built!.plans.includes(what as Built), skip: (what) => skipped.set(what as Built, performance.now() + 15000), knock: (metal) => { const far = Math.hypot(player.x - friend.walker.x, player.z - friend.walker.z); if (far < 40) { if (metal) sounds.clank(0.4 * (1 - far / 44)); else sounds.nail(); } },
    built: (what) => { if (built!.finish(what as Built)) skipped.set(what as Built, performance.now() + 4000); },
    build: (from) => {
      const p = built!.next(from, (q) => (skipped.get(q) ?? 0) > performance.now()); if (!p) { const first = built!.free ? null : built!.plans[0], short = first ? lacking(costOf(first.kind, first.mat), stockOf(stores())) : {}; if (Object.keys(short).length && !lacks_) { lacks_ = true; say2(`${NAME} needs ${listed(short)} to go on building`); } return null; } lacks_ = false;
      const c = atPiece(p, from), { stand } = c;
      if (route.clear(from, stand)) return c; const by = goBy(from, stand, (a, b) => route.clear(a, b)); return by ? { ...c, by } : c;
    },
    helps: (from, not) => (raid.on || tracking() ? null : toSite(from, not) ?? toCut(from, not) ?? toSnare(from, not) ?? toHang(from, not) ?? toFetch(from, not)),
    next: (from, not, task): Search | 'wait' | null => {
      if (task === 'tend') return toTend(from); if (task === 'mend') return toMend(friend.walker, not); if (task === 'strip') return laden(friend.mind.pack) ? null : toStrip(from, not); const { gives } = TASKS[task];
      if (gives) return !carries(friend.mind.pack, gives) || plenty(task, haul.get(gives) ?? 0) ? null : task === 'logs' ? timber(from, not) : nearestOf(task, from, not);
      if (laden(friend.mind.pack)) return null;
      const all: Search[] = horde.all.flatMap((one) => { if (!one.here || !one.doll || !one.holds) return []; const { x, z } = one.doll.at('waist'); return [{ what: one, at: { x, z }, stand: { x, z }, reach: 0.9 }]; });
      for (const h of unsearched()) if (Math.hypot(h.at.x - from.x, h.at.z - from.z) < NEAR) for (const s of h.stands) if (!push(s.x, s.z, 0.25)) all.push({ what: h, at: h.at, stand: s, reach: 0.4 });
      const off = (c: Search) => Math.hypot(c.stand.x - from.x, c.stand.z - from.z);
      const near = all.filter((c) => !not.has(c.what) && off(c) < NEAR).sort((a, b) => off(a) - off(b)), straight = near.find((c) => route.clear(from, c.stand)); if (straight) return straight;
      for (const c of near.slice(0, 12)) { const by = goBy(from, c.stand, (a, b) => route.clear(a, b)); if (by) return { ...c, by }; }
      return null;
    },
    search: ({ what }, task) => {
      if (task && task !== 'search') return gathered(task, what);
      const one = horde.all.find((k) => k === what), h = one ? null : (what as Hidden); if (one && !one.holds) return; // you were quicker
      if (h) unlid(h.place); const { left, got } = theyTake(one ? one.holds! : inIt(h!.place)); if (one) horde.left(one, left); else { looked.set(called(h!.place), left); unlid(h!.place); }
      if (got.length) say2(`${NAME} found: ${got.map(told).join(', ')}`); else if (left.length) say2(`${NAME}'s pack is full`);
    },
    searched: (task) => {
      if (task === 'tend') { if (!rackBy(friend.walker)) say2(`${NAME} ${TASKS.tend.none}`); return; }
      const { gives, none } = TASKS[task]; if ((gives || task === 'strip') && haul.size) return friend.bring(); if (gives ? !carries(friend.mind.pack, gives) : laden(friend.mind.pack)) return say2(`${NAME}'s pack is full`);
      say2(task === 'mend' && mended_ ? `${NAME} has mended ${mended_ > 1 ? `${mended_} pieces` : 'it'}` : `${NAME} ${none}`);
    },
    chop: () => { const far = Math.hypot(player.x - friend.walker.x, player.z - friend.walker.z); if (far < 45) sounds.crack((0.35 + 0.1 * Math.random()) * (1 - far / 50)); },
    points: (f) => speak(spotted(player, f)),
    hands: () => {
      const { mind } = friend, d = asked_ || health >= SEES || down ? null : dressing(mind.pack, 100 - health), give = () => { const got: Stack[] = []; for (const [id, k] of haul) { const n = Math.min(k, mind.pack.count(id)), went = n - pack.add({ id, n }); mind.pack.spend(id, went); if (went) got.push({ id, n: went }); } haul.clear();
      const what = asked_ ?? lends({ ...tally(pack.stacks), health, food: needs.food, water: needs.water, loaded: arms.rounds }, tally(mind.pack.stacks)); asked_ = null; if (what) { got.push(...helpOut(what)); lent_ = 0; }
      if (got.length) { sounds.scuff(); say2(`${NAME} gives you: ${sum(got).map(told).join(', ')}${got.some((s) => s.id === 'branch' || s.id === 'fiber') ? forWhat() : ''}`); } else say2(`Your pack is full, so ${NAME} holds on to it`); };
      if (!d) return give(); speak(d.id === 'cloth' ? RAGS : TENDS[line2_++ % TENDS.length]); sounds.scuff();
      friend.tend(() => { // with whatever they have, on you and not into your pack
        if (!mind.pack.spend(d.id, d.n)) return; health = Math.min(100, health + d.heals); wound.shut(); sounds.scuff(); say2(`${NAME} patched you up with: ${told(d)}`);
        for (const id of [...haul.keys()]) if (!mind.pack.count(id)) haul.delete(id); if (haul.size) give();
      });
    },
    visit: (places) => {
      const { mind, walker: w } = friend, want = mind.trip?.want, { health: h, seen } = dangers(mind.health, places, Math.random), got: Stack[] = []; mind.health = h;
      if (want) { // only what you asked for: the rest stays where it is, for you
        /** Neither of you has a hammer: then that comes first, where there are tools. */
        const tool = (spot: Hidden['place']['spot']) => (want === 'build' && (spot === 'tools' || spot === 'trunk' || spot === 'bed') && !pack.count('hammer') && !mind.pack.count('hammer') && !got.some((s) => s.id === 'hammer') ? 'hammer' as const : undefined), wants_ = (id: ItemId) => wanted_(want, id) || (want === 'build' && id === 'hammer' && !pack.count('hammer') && !mind.pack.count('hammer'));
        for (const p of pickPlaces(placesFor(want), w, player, seen)) {
          const key = called(p.place), fresh = !looked.has(key), stock = [...inIt(p.place)]; if (fresh && !stock.some((s) => wants_(s.id))) { const more = turnedUp(want, (mind.missed === want || !!mind.trip?.rush) && !got.length, hard().finds, Math.random, tool(p.place.spot!)); if (more) stock.push(more); }
          const takes = stock.filter((s) => wants_(s.id)), t = theyTake(takes); looked.set(key, [...t.left, ...stock.filter((s) => !takes.includes(s))]); unlid(p.place); got.push(...t.got); if (got.length && 'one' in WANTS[want]) break;
        }
        if (got.length) { if (mind.missed === want) mind.missed = undefined; } else if (seen) mind.missed = want;
      } else for (const p of pickPlaces(unsearched(), w, player, seen)) { unlid(p.place); const t = theyTake(inIt(p.place)); looked.set(called(p.place), t.left); unlid(p.place); got.push(...t.got); }
      if (want) for (const s of got) keeps(s.id, s.n); say2(`${NAME} is on the way back`); return sum(got);
    },
    back: (got) => say2(`${NAME} is back${friend.mind.health < 60 ? ', hurt,' : ''} ${got.length ? `with: ${got.map(told).join(', ')}` : 'and found nothing'}`),
    used: (id) => { if (Math.hypot(player.x - friend.walker.x, player.z - friend.walker.z) < 30) say2(`${NAME} used: ${ITEMS[id].name}`); },
    swing: () => { if (Math.hypot(player.x - friend.walker.x, player.z - friend.walker.z) < 15) sounds.swing(); },
    door: () => { sounds.latch(true); const t = ride?.t; if (t) { t.opened.right = true; setTimeout(() => { if (t.opened.right) { t.opened.right = false; sounds.latch(false); } }, 800); } },
    doorTo: (from, to) => { const o = between(doors.filter((o) => !ways.some((w) => w.door === o && w.boards)), from, to, (at) => route.clear(from, at)); if (!o) { const b = doorBetween(built!.all, from, to, (at) => route.clear(from, at)); return b && { at: b.at, side: b.side, swing: (open) => { if (b.piece.gone || b.piece.open === open) return !b.piece.gone; if (!open && inDoor(b.piece)) return false; built!.swing(b.piece); if (Math.hypot(player.x - b.at.x, player.z - b.at.z) < 25) sounds.latch(open); return true; } }; } const from_ = Math.sign(outOf(o, from)) || 1; return { at: before(o, from), side: (p) => outOf(o, p) * from_, swing: (open) => swingDoor(o, open) }; },
    up: () => say2(`${NAME} is back on their feet`), beside: () => ride && stepOut(ride.t.car, { ...valley, heightAt: floorAt, wallPush: (x, z, r, feet) => push(x, z, r, feet, false) }, ride.drive.y),
  });
  if (together) friend.leave();
  friend.mind.can = mates; friend.mind.lived = () => memory.kept; scene.add(friend.object);
  /** Your body, your companion's, and the one of whoever plays with you. */
  const become = (w: Who) => {
    who = w; NAME = HEROES[other(w)].name; scene.remove(mine.object, twin.object, friend.object); mine = body(); twin = second(); mine.object.visible = twin.object.visible = false;
    friend.wear(heroes[other(w)](groundFor(() => friend.walker), gun.guns)); scene.add(mine.object, twin.object, friend.object);
  };
  const beside = (s: PlayerState) => { const x = s.x + Math.cos(s.yaw) * 1.7, z = s.z - Math.sin(s.yaw) * 1.7, at = push(x, z, BODY) ?? { x, z }; player.place(at.x, at.z, s.yaw, 0); look(); meet(); };
  joinIn = () => { // beside whoever is here already
    raid.big = hard().horde; pockets.plenty = hard().finds; stockUp(); const p = together!.theirs(), k = together!.truck(); if (p) beside(p.s); else horde.begin(you); if (gone_) gone_.goes = true; enter(); if (k && k.seat !== 'beside' && trucks[k.car]) getBeside(trucks[k.car]); // whoever was here first has the dead already
  };
  /** You picked who to be, and the game begins. */
  const playAs = (w: Who, how: LevelId) => {
    level = how; raid.big = hard().horde; pockets.plenty = hard().finds; stockUp();
    if (w !== who) {
      become(w);
      friend.object.visible = true; const first = land.soon(friend.object); friend.object.visible = false; leftovers = Promise.all([leftovers, first]); // the other body, before it is first seen
    }
    // the two of you start out together, side by side
    const { x, z } = { x: player.x + Math.cos(player.yaw) * 1.7, z: player.z - Math.sin(player.yaw) * 1.7 }, at = push(x, z, 0.35) ?? { x, z };
    friend.mind.met = true; friend.mind.order = 'follow'; friend.walker.place(at.x, at.z, player.yaw);
    if (gone_) gone_.goes = true; enter();
  };
  createWhoPage($('who'), (w, how) => {
    if (SAVED && DISK) return reopen({ slot: spot_ ?? 1, fresh: { who: w, level: how }, go: true }, 'Starting your new game'); // somebody else's world stands here
    begins(() => { if (spot_ !== null && DISK && SHELF) { clearSlot(DISK, spot_); SHELF.use(spot_); notes.length = 0; void album.to(inSlot(PHOTOS_KEPT, spot_)); } playAs(w, how); });
  });
  if (INTENT?.go) { const { fresh } = INTENT; awaited.go = fresh ? () => playAs(fresh.who, fresh.level) : () => enter(); }
  const befriend = (dt: number) => {
    const foes: Seen[] = [], w = friend.walker, r = ride;
    for (const one of horde.all) { if (!one.here || one.mind.state === 'dead') { if (seenBy.delete(one) && one.here) { inside_.fight.fell(); const k = one.walker; if (Math.hypot(k.x - w.x, k.z - w.z) < 2.4) moment('blood'); else if (!r && Math.hypot(k.x - player.x, k.z - player.z) < 2.2) moment('bloodYou'); } continue; } let s = seenBy.get(one); if (!s) seenBy.set(one, (s = { x: 0, z: 0, hunts: false, one })); s.x = one.walker.x; s.z = one.walker.z; s.hunts = one.mind.state !== 'wander'; foes.push(s); }
    if (r && !friend.aboard && inWay(r.t.car, w.x, w.z, BODY) && rideTops) { const q = rideTops.push(w.x, w.z, BODY, w.y); if (q) Object.assign(w, q); } // pushed aside, never run over
    friend.update(dt, { x: player.x, y: player.y, z: player.z, yaw: player.yaw, speed: r ? Math.abs(r.drive.speed) : player.speed, running: player.running, crouched: r ? 0 : player.crouched, down: down > 0 || fly !== null, eye: you.eye, tracks: tracking() }, foes, r && { car: r.t.car, object: truckViews[trucks.indexOf(r.t)].view.object, still: r.drive.still && r.engine, speed: Math.abs(r.drive.speed) });
    minding(dt, foes); feelings(dt, foes);
    // driving off without them
    const left = r && Math.abs(r.drive.speed) > 4 && !friend.aboard && !friend.trek && friend.mind.met && friend.mind.order === 'follow';
    left_ = left ? left_ + dt : 0; if (left_ > 0.5 && left_ - dt <= 0.5) say2(`${NAME} is not in the truck. Stop to let them in`);
  };
  /** Your companion, as the dead find them. */
  const mateNow = (): You | null => {
    if (together) { // whoever plays with you
      const p = together.theirs(), noise = theirNoise; theirNoise = 0; if (!p) return null; const { s } = p, low = Math.max(0.45 * s.crouched, 1.15 * s.prone);
      return Object.assign(mate, { x: s.x, y: s.y, z: s.z, eye: { x: s.x, y: s.y + 1.62 - low, z: s.z }, facing: { x: -Math.sin(s.yaw), y: 0, z: -Math.cos(s.yaw) }, down: s.down || !!p.more.rest, loud: Math.max(noise, p.more.ride?.seat === 'wheel' && p.more.ride.go.engine ? LOUD.idle + (LOUD.drive - LOUD.idle) * Math.min(1, Math.abs(p.more.ride.go.speed) / 15) : 0, s.speed < 0.3 ? HEARD.still : s.prone > 0.5 ? HEARD.crawl : s.crouched > 0.5 ? HEARD.crouch : s.running ? HEARD.run : HEARD.walk) });
    }
    const w = friend.walker; if (friend.aboard || friend.trek || !friend.mind.met) return null;
    return Object.assign(mate, { x: w.x, y: w.y, z: w.z, eye: friend.eye(), down: friend.mind.down !== null, loud: w.speed < 0.3 ? HEARD.still : w.crouched > 0.5 ? HEARD.crouch : w.running ? HEARD.run : HEARD.walk });
  };
  const meet = () => { const h = ride && out() ? onCar(ride.t.car, SEAT.x, SEAT.z) : null; Object.assign(you, { eye: h ? { x: h.x, y: ride!.drive.y + SEAT.y, z: h.z } : camera.position, x: player.x, y: player.y, z: player.z, down: low_() || fly !== null || tools.unseen, loud: ride ? ride.loud : performance.now() < hammered ? HAMMER : !player.grounded || player.running ? HEARD.run : player.speed < 0.3 ? HEARD.still : player.prone > 0.5 ? HEARD.crawl : player.crouched > 0.5 ? HEARD.crouch : HEARD.walk }); };
  const live = { on: false }, word_ = new Word(); let /** The other computer thinks for the dead and the animals. */ led_ = false, /** How far off a shot of the other player's was heard, until the animals have heard it (m), and until their truck is heard next (s). */ theirBang = 0, theirFright = 0, /** How long nobody has told this computer where the dead are (s). */ lone_ = 0; const /** A bite the other computer tells of reaches this far, as it is seen here (m). */ REACHED = 2.4;
  /** The animals: they think here, for both of you, or they are where the other computer says. */
  const roaming = (dt: number, here: boolean) => {
    if (shotNow) herds.scare(player, shotNow * 1.2);
    const me = !here || fly || low_() || tools.unseen ? null : { x: player.x, z: player.z, crouching: player.crouched > 0.5 || player.prone > 0.5, running: player.running, moving: player.speed > 0.3 }, seen = led_ ? together!.wild() : null, p = together?.theirs();
    if (seen) herds.follow(dt, seen, player, me);
    else if (!second_() || lone_ > 1.5) {
      if (p) { if (theirBang) herds.scare(p.s, theirBang * 1.2); if (p.more.ride?.seat === 'wheel' && p.more.ride.go.engine && (theirFright -= dt) <= 0) { theirFright = 1; herds.scare(p.s, 45); } }
      herds.update(dt, land.clock.hour, player, me, p ? { at: p.s, you: p.s.down || p.more.rest ? null : { x: p.s.x, z: p.s.z, crouching: p.s.crouched > 0.5 || p.s.prone > 0.5, running: p.s.running, moving: p.s.speed > 0.3 } } : null);
    } else herds.told.length = 0;
    theirBang = 0; follows(dt, here);
    for (const { what, at, bite, who } of herds.told) { if (what === 'hit' && who === 'mate') continue; const far = Math.hypot(at.x - player.x, at.z - player.z); if (what === 'hit' && blocked(at, bite * hard().bite * GUARD.beast, `The ${NATURE[at.kind].name} got you`)) continue; else if (what === 'hit') struck(bite * hard().bite, `The ${NATURE[at.kind].name} got you`, at); else if (far < 95) sounds.groan((what === 'huff' ? 0.35 : 1) * (1 - far / 95) ** 2); }
  };
  const neighbors = (dt: number) => {
    const here = playing() || live.on; if (!here && !(together && menu.started && together.room.peer)) return; // the menu is up: everything waits, but not for somebody who plays with you
    meet(); const theirs = together && together.room.peer && !together.room.first ? together.dead() : null; led_ = !!theirs; lone_ = theirs ? 0 : lone_ + dt; if (!here) you.down = true; // with the menu up the dead leave you alone
    if (!asleep && tools.dead === null) { const now = theirs ? raid.follow(theirs.raid, land.clock.hours, standing()) : raid.update(land.clock.hours, standing()); if (now) owed = true; if (now === 'starts') { sign('The horde is here'); say2('They know where you are'); for (let i = 0; i < 5; i++) setTimeout(() => sounds.groan(0.3 + 0.08 * i), i * 420); shake(0.6, 0.6, 500); } else if (now) { sign(now === 'cleared' ? 'That was the last of them' : 'Dawn. You held out'); if (!fell_) { hordes++; const was = pack.places; pack.earned = extraPlaces(hordes); setTimeout(() => say2(`Hordes survived: ${hordes}. ${pack.places > was ? 'You can carry more now' : 'Search the dead: they had things on them'}`), 1500); } } if (now) fell_ = false; if (down && raid.on) fell_ = true; }
    if (owed && !down && !asleep) { owed = false; checkpoint(); } else if (keeper.due(dt, safe())) checkpoint(true);
    view_.setFromProjectionMatrix(sight_.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
    horde.shared = !!together?.room.peer;
    if (theirs) { horde.follow(dt, you, theirs); for (const { i, g } of together!.bites()) { const one = horde.all[i]; if (one?.here && one.g === g && !one.doll && here && !you.down && Math.hypot(one.walker.x - player.x, one.walker.z - player.z) < REACHED) bitten(one.walker); } }
    else if (!horde.shared || together!.room.first || lone_ > 1.5) horde.update(dt, you, shotNow, mateNow()); // the second one waits a moment for word from the first, and then goes on without
    roaming(dt, here); if (horde.shared) together!.crowd(() => horde.sight(), lively(herds.animals, apart), () => word_.due(herds.animals, apart)); if (!here) return; befriend(dt);
    if (down && ride) getOut(true);
    sleeping(dt);
    shotNow = 0;
    if (tools.safe) { wound.shut(); health = needs.food = needs.water = 100; needs.slept(); }
    if (down) { // with a friend about you lie there first, and they can help you up. While they are at it, no time runs
      const m = mateIs(), t = m && !m.down ? together!.theirs()!.s : null, held = t !== null && t.deed?.how === 'help' && Math.hypot(t.x - player.x, t.z - player.z) < 2.6; lain += dt; if (!waking_) { down = lies(down, m); if (!held) down -= dt; }
      if (!on('search')) freed = true; gives = freed && on('search') ? gives + dt : 0; if (t && gives > GIVES_UP) down = 0; if (waking_ || down <= 0) down = wakesAt() ? 0 : 0.01;
      if (t && down > 0 && !waking_) say2(held ? `${NAME} is helping you up` : `${NAME} can help you up. ${Math.ceil(down)}. Hold ${keyFor('search')} to give up`);
      if (down <= 0) { down = 0; const { drops, health: wakes, fed } = hard(), had = pack.stacks.length > 0; if (drops) { const bag_ = pack.take('sleepbag'); /* your own sleeping bag stays with you */ dropBag(bags, pack.stacks, { x: player.x, y: Math.max(floorAt(player.x, player.z, player.y + 0.5), tops.topAt(player.x, player.z, player.y + 0.1)), z: player.z }); bagsDrawn.show(bags); if (bag_) pack.add({ id: 'sleepbag', n: 1 }); arms.keep(); }
      health = wakes; wound.shut(); needs.slept(); stance.mode = 'stand'; pack.add({ id: 'rounds', n: Math.max(0, 12 - arms.ammo.pistol - pack.count('rounds')) }); needs.food = Math.max(fed, needs.food); needs.water = Math.max(fed, needs.water); toStart(); if (home) { putBack(home); meet(); horde.begin(you); sign('You wake up'); }
      if (!raid.on && !together) checkpoint(true); const why = wakeLine(ended, drops && had); if (why) { say2(why); told_ = Math.max(told_, 6); } } } // kept, so loading again does not undo it. In a horde it is kept when that is over
    // you wake up where you last slept, or where you began
    else { calm += dt; if (calm > needs.waits) health = Math.min(100, health + dt * wound.mends(needs.mends)); if (health <= 0 && !down) fell(needs.water <= 0 ? 'You died of thirst' : 'You starved'); }
    const red = String(Math.round((1 - Math.max(0, health) / 100) * 20) / 20);
    if (hurt.style.opacity !== red) hurt.style.opacity = red; marks_.step(dt, player);
  };
  const fire = () => {
    if (!isGun(arms.id)) return;
    shake(arms.id === 'pistol' ? 0.5 : 1, 0.4, arms.id === 'pistol' ? 90 : 150);
    const stats = rack.gun(arms.id), stray = strayNow(); shotNow = stats.heard; flashed = stats.flash; const met_ = new Map<Animal, { n: number; where: HitWhere }>(), hits = Array.from({ length: stats.pellets }, () => {
      const d = scatter(ahead, stray, Math.random), hit = cast(camera.position, d, stats.range, world), far = stats.range, them = horde.hit(camera.position, d, hit?.distance ?? far), wild = herds.hit(camera.position, d, them?.distance ?? hit?.distance ?? far, animals.headOf);
      const stop = wild?.distance ?? them?.distance ?? hit?.distance ?? far;
      for (const w of ways) if (w.glass && meets(w, camera.position, d) < stop) smash(w);
      for (const g of panes(built!.all, camera.position, d, stop)) smashKit(g);
      if (caseMet(d) < stop) smashCase();
      if (wild) { const at = camera.position.clone().addScaledVector(new Vector3(d.x, d.y, d.z), wild.distance); effects.body(at); const all_ = met_.get(wild.animal); met_.set(wild.animal, { n: (all_?.n ?? 0) + stats.damage, where: all_ && WHERE.indexOf(all_.where) > WHERE.indexOf(wild.where) ? all_.where : wild.where }); return { hit: null, end: at }; }
      if (them) {
        const at = camera.position.clone().addScaledVector(new Vector3(d.x, d.y, d.z), them.distance);
        effects.body(at); horde.hurt(them, stats.damage, you, { at, d, push: stats.push });
        return { hit: null, end: at };
      }
      return { hit, end: hit?.at ?? { x: camera.position.x + d.x * far, y: camera.position.y + d.y * far, z: camera.position.z + d.z * far } };
    });
    for (const [a, { n, where }] of met_) wounded(a, n, player, where); // all the pellets of one shot are one hit
    if (!steady.matches) flash.fire(arms.id, Math.min(...hits.map((h) => Math.hypot(h.end.x - camera.position.x, h.end.y - camera.position.y, h.end.z - camera.position.z))), (renderer.toneMappingExposure - 1.4) / 2);
    inside_.fight.shot(); { const w = friend.walker, c = camera.position, to = { x: w.x - c.x, y: w.y + 1.3 - c.y, z: w.z - c.z }, t = to.x * ahead.x + to.y * ahead.y + to.z * ahead.z, far = Math.max(...hits.map((h) => Math.hypot(h.end.x - c.x, h.end.y - c.y, h.end.z - c.z))); if (t > 0.6 && t < Math.min(far, 25) && Math.hypot(to.x - ahead.x * t, to.y - ahead.y * t, to.z - ahead.z * t) < 0.6) moment('nearMiss'); }
    effects.shot(gun.muzzle(from), hits, arms.id === 'pistol' ? gun.ejection(brass) : null, side.set(1, 0, 0).applyQuaternion(camera.quaternion));
    const soft = 1 - 0.3 * player.crouched - 0.2 * player.prone; // steadier from low down
    player.look((Math.random() - 0.5) * stats.kick * 0.5, -stats.kick * stats.climb * 0.45 * soft);
    feel.kick(stats.kick * 1.1 * soft, (Math.random() - 0.5) * stats.kick * 0.6);
  };
  const strayNow = () => strayOf(rack.gun(isGun(arms.id) ? arms.id : 'pistol'), { aim: gun.aim(), speed: player.speed, grounded: player.grounded, crouched: player.crouched, prone: player.prone, heat: feel.heat });
  const blows = new Swings(), JOLT: Record<Blow, [number, number, number]> = { whip: [-0.016, 0.014, 0.012], club: [-0.022, 0.018, 0.014], butt: [-0.008, 0.024, 0.014], chop: [-0.03, 0.006, 0.01], hack: [-0.012, 0.024, 0.02], thrust: [0.012, 0.002, 0.003], cut: [-0.005, 0.016, 0.012], cut_back: [-0.005, -0.016, -0.012], stab: [0.014, 0.004, 0.004], shove: [0.01, -0.006, -0.006], kick: [0.026, 0.008, 0.008] };
  /** What you swung lands: on whoever is in front of you, or on the wall. */
  const strike = () => {
    const { reach, damage: plain, push, shove } = arms.hit, damage = plain * (needs.strong ? STRONG : 1), way = wayOf(arms.id, blows.n, arms.off), blunt = isGun(arms.id) || arms.off, them = horde.near(camera.position, ahead, reach), wild = them ? null : herds.hit(camera.position, ahead, reach + 0.3, animals.headOf);
    /** It meets something: the blow stays there a moment, and you feel it the way it was going. */
    const met = (end = false, hard = 1) => { arms.catch(catchOf(way, end)); if (!steady.matches) feel.jolt(...(JOLT[way].map((v) => v * hard) as [number, number, number])); wears(); };
    if (!wild && !them && !arms.off && (hew() || quarry())) return met();
    if (wild) { wounded(wild.animal, damage, player, wild.where); effects.body(camera.position.clone().addScaledVector(ahead, wild.distance)); sounds[blunt ? 'thump' : 'cut'](); met(); }
    else if (them) { const w = them.one.head, end = horde.hurt(them, damage, you, { at: { x: w.x, y: w.y - 0.15, z: w.z }, d: { x: ahead.x, y: 0.1, z: ahead.z }, push }, shove); if (end) inside_.fight.hand(arms.off ? undefined : isGun(arms.id) ? 'the back of a gun' : `a ${ITEMS[arms.id].name.toLowerCase()}`); if (!arms.off) effects.body({ x: camera.position.x + ahead.x * 0.9, y: camera.position.y + ahead.y * 0.9 - 0.1, z: camera.position.z + ahead.z * 0.9 }); sounds[blunt ? 'thump' : 'cut'](); met(end, end ? 1.35 : 1); }
    else if (((pane) => { if (pane) smash(pane); return pane; })(ways.find((w) => w.glass && meets(w, camera.position, ahead) < 1.4))) met();
    else if (caseMet(ahead) < 1.7) { smashCase(); met(); }
    else if (((g) => { if (g) smashKit(g); return g; })(panes(built!.all, camera.position, ahead, 1.4).find((g) => g.t < (cast(camera.position, ahead, 1.4, world)?.distance ?? 9)))) met();
    else if (cast(camera.position, ahead, 1.3, world)) { sounds.knock(); met(false, 0.8); }
  };
  /** What makes you ready (`gun/ready.ts`): the dead and animals, never your companion or whoever plays with you. */
  const wary = new Wary(), toSee = (): Sight[] => [...horde.all.filter((k) => k.here && k.mind.state !== 'dead').map(({ head: h, walker: w }) => ({ x: h.x, y: h.y, z: h.z, mid: { x: w.x, y: w.y + 1, z: w.z } })), ...herds.animals.filter((a) => a.state !== 'dead' && Math.hypot(a.x - player.x, a.z - player.z) < AWAKE).map((a) => ({ x: a.x, y: a.y + NATURE[a.kind].high * a.size, z: a.z, small: a.kind === 'rabbit' }))];
  const eyes = () => {
    const lights = [...burning_, ...workLight(), ...streetLights()], w = torch.way, at = camera.position;
    return { eye: at, ahead, half: Math.min(1.1, Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect) * 0.95), night: isNight(land.clock.hour), open: clear,
      lit: (p: Vec) => lights.some((l) => Math.hypot(l.x - p.x, l.z - p.z) < 7) || (torch.on && ((p.x - at.x) * w.x + (p.y - at.y) * w.y + (p.z - at.z) * w.z) / Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z) > Math.cos(BEAM.wide)) };
  };
  let shots_ = 0;
  /** 0 to 1: how far the gun is up after a run or a climb. `early`: a pull of the trigger that is waiting for that. */
  let up = 1, early = 0, still = 0, chopped = -1;
  const shoot = (dt: number) => {
    gun.object.visible = !fly && !down && !filming() && !carry && !mover.on && !ride && !fitting && (!built!.on || (prying !== null && prying.tool !== 'hammer')) && !phone.lens && using.now?.what !== 'board' && !(prying && prying.tool === 'hammer'); // the menus show only the place
    if (carry && (down || wants.fire || wants.bash || wants.pick)) setDown(); // you need your hands
    if (carry && carried) {
      nothing();
      carried.visible = !fly && !filming(); // over your right shoulder: its front half is behind you, and its hind legs hang down in front
      const step = player.speed > 0.4 ? Math.sin(performance.now() / 270) * 0.014 : 0; carried.quaternion.copy(camera.quaternion).multiply(own.turn); carried.position.copy(own.at); carried.position.y += step; carried.position.applyQuaternion(camera.quaternion).add(camera.position);
    }
    if (built!.on && (ride || fitting || fly || down || asleep || carry || using.now?.what === 'board')) built!.close();
    if ((line || rodView.held) && (wants.fire || wants.aim || wants.swap || wants.pick || wants.bash || wants.reload || player.speed > 1.2 || player.climbing !== null || ride || fitting || built!.on || down || asleep)) takeIn();
    if (ride || fitting || built!.on || line || phone.out) nothing();
    { const job = using.now && (using.now.what === 'strip' || using.now.what === 'board' || using.now.what === 'cut') ? using.now.k : null; if ((job === null) !== work_.hidden) work_.hidden = job === null; if (job !== null) work_.style.setProperty('--k', job.toFixed(3)); }
    dot.hidden = built!.book || fly !== null || fitting !== null || (ride !== null && !atSeat());
    if (fly || down) { nothing(); early = 0; if (fly) return; }
    camera.getWorldDirection(ahead); built!.update(playing() || live.on ? dt : 0, camera.position, ahead, camera); mover.update(!(built!.on || ride || down || fly || fitting || asleep || carry || sat || line || phone.out));
    const blade = !isGun(arms.id), near = blade ? null : cast(camera.position, ahead, CLOSE, world), tucked = near ? Math.min(1, (CLOSE - near.distance) / 0.5) : 0, 
      hands = wants.fire || wants.aim || wants.reload || wants.swap || wants.bash || wants.pick || player.running || player.climbing !== null || down > 0 || player.speed > 3;
    const works = using.now?.what === 'fit' || using.now?.what === 'bench', off = works && (hands || Math.hypot(player.x - worksAt.x, player.z - worksAt.z) > 0.7); if (off) say2('You stopped. Nothing has changed');
    if (hands || off) using.stop(); // anything else you do breaks it off
    const held_ = grip.update(dt, on); if (held_) { if (held_.held) unmake(held_.what, onward); else if (!onward && held_.what === 'search') { if (taps()) search(); else { const it = apartHint(); if (it) say2(it.hint); } } }
    const done = using.update(dt); if (done !== 'strip') { if (prying && using.now?.what !== 'strip') prying = null; working(); }
    if (tapped_ && !using.now) { const soon = performance.now() - tapped_ < SOON; tapped_ = 0; if (soon && playing()) { if (on('search')) does('search', ''); else if (taps()) search(); } }
    const busy = player.running || player.climbing !== null || using.now !== null || carry !== null;
    const meal = using.now && remedy && (using.now.what === 'eat' || using.now.what === 'drink') ? MEALS[remedy] : undefined;
    if (meal) { if (mouthful(meal.way, at_, using.now!.k)) { if (using.now!.what === 'drink') sounds.gulp(); else sounds.bite(!!meal.crisp); } at_ = using.now!.k; }
    if (using.now?.what === 'search' && using.deed?.how === 'chop') { const b = blowsAt(using.deed.k / doing('chop').does), hit = timesOf(axeIn(pack) ?? 'hatchet').lands / timesOf(axeIn(pack) ?? 'hatchet').seconds; if (b.k >= hit && (chopped !== b.n)) { chopped = b.n; sounds.crack(0.35 + 0.1 * Math.random()); if (!steady.matches) feel.jolt(...JOLT.chop); } } else chopped = -1;
    if (done === 'strip') { if (prying) cameApart(); } else if (done) { const had = packed(); (done === 'eat' || done === 'drink' || done === 'pills' || done === 'bandage' ? patched : found)(); using.holds(gained(had, pack.stacks)); }
    if (waysDrawn.swing(filming() ? null : using.now?.what === 'board' || (using.now && prying?.tool === 'hammer') ? using.now.k : built!.on && !using.now && (built!.free || pack.count('hammer')) ? 0.5 + 0.25 * (built!.blow ?? 0) : null, camera, prying ? prying.long / BEAT_ : undefined) && !built!.on && !prying) { sounds.nail(); hammered = performance.now() + 700; feel.kick(0.004, 0); }
    up = busy ? 0 : Math.min(1, up + dt / RAISE);
    const aiming = wants.aim && !blade && !down && arms.reloading === null && arms.bashing === null && !busy && tucked < 0.5;
    if (wants.fire) early = EARLY;
    early = Math.max(0, early - dt);
    wants.fire = early > 0 && (blade ? arms.bashing === null : up >= 1 && tucked <= 0.75); // a gun not while running, nor with the muzzle against a wall
    if (wants.fire || (!blade && arms.bashing !== null)) early = 0;
    if (player.climbing !== null) nothing();
    guarding = wants.aim && blade && !down && !busy && !needs.winded && arms.bashing === null; wants.guard = guarding;
    const turned_ = swingAt(arms.id, arms.bashing, blows.see(arms.bashing), arms.off), much = steady.matches ? 0 : 1; // the view goes a little with it
    feel.swing[0] = turned_[3] * 0.018 * much; feel.swing[1] = turned_[5] * 0.016 * much; feel.swing[2] = turned_[5] * 0.022 * much;
    if (flies > 0 && (flies -= dt) <= 0) effects.empty(gun.ejection(brass), side.set(1, 0, 0).applyQuaternion(camera.quaternion), arms.id === 'rifle'); // the empty is out once the bolt is back
    for (const what of arms.update(dt, wants)) {
      if (what === 'shot') { sounds[arms.id !== 'pistol' ? (arms.id as 'shotgun' | 'pump' | 'rifle') : rack.gun('pistol').heard < 40 ? 'muffled' : 'shot'](); fire(); spent = arms.id === 'pump' || arms.id === 'rifle'; }
      if (what === 'rack') { const bolt = arms.id === 'rifle'; if (bolt) sounds.bolt(); else sounds.rack(); if (spent) flies = bolt ? 0.41 : 0.17; spent = false; }
      if (what === 'swing') { sounds.swing(); needs.spend(arms.off === 'kick' ? KICKED : SWUNG); }
      if (what === 'bash') strike();
      if (what === 'dry') { sounds.dryClick(); if (isGun(arms.id) && !arms.spare[arms.id]) say2(arms.rounds && arms.guns().length > 1 ? `Empty. Try ${arms.guns().length > 2 ? 'another' : 'the other'} gun` : `Out of rounds. ${keyFor('bash')} to hit`); }
      if (what === 'reload' && arms.id === 'rifle') sounds.bolt(1); else if (what === 'reload' && arms.id !== 'pump') sounds.reloadOut();
      if (what === 'loaded') { if (arms.id === 'pump') sounds.shell(); else if (arms.id === 'rifle') { sounds.round(); if (arms.reloading === null) sounds.bolt(2); } else sounds.reloadIn(); }
    }
    nothing();
    me = {
      x: player.x, y: player.y, z: player.z, yaw: player.yaw, pitch: player.pitch, speed: player.speed, grounded: player.grounded, running: player.running, crouched: player.crouched, prone: player.prone, lean: player.lean, climbing: player.climbing,
      gun: arms.id, ammo: isGun(arms.id) ? arms.ammo[arms.id] : 0, aiming, reload: arms.reloading, ...(arms.racking !== null ? { rack: arms.racking } : {}), bash: arms.bashing, shots: arms.shots, parts: rack.on[arms.id], down: down > 0, use: using.now && remedy && (using.now.what === 'eat' || using.now.what === 'drink') ? { ...using.now, item: remedy, ...(made_ ? { mix: made_ } : {}) } : using.now, light: torch.on, ...(carry ? { load: true } : {}), ...(arms.off && arms.bashing !== null ? { off: arms.off } : {}), ...(guarding ? { guard: true } : {}), ...(calm < 0.3 && health < 100 ? { hurt: true } : {}), ...(rising !== null ? { whole: { move: 'get_up' as const, at: rising * 2 } } : {}),
    };
    const deed = using.deed;
    if (deed?.how === 'chop') { if (deed.k < doing('chop').does) me = { ...me, gun: axeIn(pack) ?? 'hatchet', parts: rack.on[axeIn(pack) ?? 'hatchet'], bash: blowsAt(deed.k / doing('chop').does).k, wood: true, use: null }; }
    else if (deed) me = { ...me, deed, to: using.at };
    else if (together && busy_ && !playing() && menu.at === 'craft') me = { ...me, ...(busy_ === 'fire' ? { crouched: 1 } : {}), deed: { how: 'put', k: Math.min(0.99, ((performance.now() / 1000) % 2) / 0.9) } }; // they see you at it, not standing there with an axe
    if (prying && using.now) { // a hammer has hands of its own (`waysDrawn`)
      const { tool, long } = prying, { k } = using.now, t = (k * long) / BEAT_;
      if (!tool) me = { ...me, use: null, deed: { how: 'yank', k } };
      else if (tool && isHafted(tool)) me = { ...me, gun: tool, bash: t % 1, wood: true, use: null };
      else if (isHeld(tool)) me = { ...me, gun: tool, use: { what: 'cut', k } };
      else if (tool !== 'hammer') me = { ...me, use: null, deed: { how: tool === 'knife' ? 'saw' : 'wrench', k: k * long < 0.24 ? (k * long / 0.24) * 0.3 : toil(tool === 'screwdriver' ? t * 1.3 : t), item: tool } };
    }
    if (arms.bashing !== null && !arms.off && (isAxe(arms.id) ? atWood() : arms.id === 'pickaxe' && rockBy())) me = { ...me, wood: true };
    if (line || rodView.held) me = { ...me, gun: 'hatchet', rod: true, bash: null, reload: null, aiming: false, use: null, deed: undefined };
    if (phone.up > 0 && !deed) { me = { ...me, aiming: false, deed: { how: 'phone', k: phone.out ? phone.eased * 0.5 : 1 - phone.eased * 0.5 } }; Object.assign(gun.phoneAt, heldAt(phone.box, innerWidth, innerHeight, camera.fov, SCALE, phone.eased)); }
    gun.update(me, tucked, camera, dt, gun.object.visible && wary.update(dt, arms.shots !== shots_, toSee, eyes)); shots_ = arms.shots;
    effects.update(dt);
    dot.classList.toggle('gone', gun.aim() > 0.5 || busy); dot.classList.toggle('alone', !withLines(isGun(arms.id) && gun.object.visible, gun.points(), wary.on, canUse));
    const gap = `${Math.round((Math.tan(strayNow()) / Math.tan((camera.fov * Math.PI) / 360)) * (canvas.clientHeight / 2)) + 8}px`;
    if (dot.style.getPropertyValue('--gap') !== gap) dot.style.setProperty('--gap', gap);
  };
  /** The controller: what it is doing, what its buttons mean, and whether it is what you came in with. */
  let inHand = () => false, grabbing = 0, /** The mouse is ours already, and the last of the loading is not done. */ waits = false, charge = batteryOf(saved?.phone);
  let sticks: Hands = STILL, padIn = false, viaPad = false, padX_ = false, dash = false, menuHeld = false, seat_ = 'foot', looked_ = 0, now_ = 0, shook = 0;
  let ours = false, /** When the browser took it away on Esc: some send the key along as well. */ mouseOut = -1e9;
  const presses = new Presses(), steps = new Steps(), turning = new Turning(), locked = () => document.pointerLockElement === canvas, /** The mouse is let go of by the game, not by the browser on Esc. */ freeMouse = () => { if (locked()) { ours = true; document.exitPointerLock(); } }, playing = () => !waits && (padIn || locked() || inHand() || grabbing > 0);
  const feel = new Feel();
  let fly: FreeFly | null = null;
  const sign = (text: string) => { place.textContent = text; place.classList.remove('show'); void place.offsetWidth; place.classList.add('show'); };
  const goTo = (i: number) => {
    const v = STOPS[i];
    if (!v) return;
    const pose = viewpointPose(v, valley);
    fly = null; closeFit(); if (ride) friend.out(ride.t.car); quit();
    player.place(v.pos.x, v.pos.z, pose.yaw, pose.pitch);
    if (i === START && near_ && HERE === 'concrete') { const to = heart(near_); player.yaw = Math.atan2(player.x - to.x, player.z - to.z); player.pitch = 0; } // the town before you, not the woods
    look(); camera.getWorldDirection(ahead); meet(); horde.begin(you);
    sign(v.name);
  };
  /** Where you began. */
  const toStart = () => { goTo(START); if (!atStore) return; putBack(STORE_AT); look(); camera.getWorldDirection(ahead); meet(); horde.begin(you); place.textContent = ''; place.classList.remove('show'); };
  /** From the mod menu. Why not, or nothing. */
  const takeOff = () => {
    if (fly) return ''; if (ride || fitting || down || asleep) return ride ? 'Get out of the truck first' : 'Not now';
    using.stop(); built!.close(); shore_ = { x: player.x, z: player.z };
    sat = null; fly = new FreeFly({ x: player.x, y: player.eyeY + LIFT, z: player.z }, player.yaw, player.pitch); return '';
  };
  /** Where you last were over dry land. */
  let shore_ = { x: 0, z: 0 };
  /** Back on your feet: on what is under you, `y` high, or back on dry land. */
  const touchDown = (y: number) => {
    if (!fly) return; const { pos: { x, z }, yaw, pitch } = fly, dry = valley.waterDepthAt(x, z) <= DEEP || floorAt(x, z, y) > valley.heightAt(x, z), at = dry ? { x, z } : shore_, spot = push(at.x, at.z, BODY, y) ?? at;
    player.place(spot.x, spot.z, yaw, pitch); player.y = dry ? floorAt(spot.x, spot.z, y) : player.y; fly = null; tapped.clear(); stance.mode = 'stand'; easing = EASE; sounds.scuff(); sign('Walking');
  };

  const pace = pacing({ renderer, min: WORLD_QUALITY[tier].minScale, done: gpuDone(renderer) }); tuner.paced(pace);
  const meter = fpsMeter({ tier: `${TITLE[tier]} graphics, ${tuner.choice === 'auto' ? 'picked by Auto' : 'picked by hand'}`, canvas, scale: () => pace.scale, chip: tuner.chip, busy: () => `Of the dead about: ${horde.all.filter((k) => k.here).length}` });
  const keys = new Set<string>(), turn = { yaw: 0, pitch: 0 }, stance = new Stance();
  /** Pressed since the last frame, and what stays on until pressed again. */
  const tapped = new Set<Action>(), stays = { aim: false, lean: 0 };
  const on = (a: Action) => settings.binds[a].some((c) => c !== '' && keys.has(c)) || presses.held.has(a);
  let placed = START;
  // your phone. The world goes on while you look at it
  const charger = () => (ride !== null && ride.engine) || (!!power.g && power.g.on && !power.g.held && Math.hypot(power.g.x - player.x, power.g.z - player.z) < BESIDE && Math.abs(power.g.y - player.y) < 2), DEAD = 'Your phone is dead. A truck with its engine on charges it, or a running generator';
  let snapping = false, toldCharge = false;
  if (INTENT?.fresh && DISK) clearSlot(DISK, INTENT.slot); // what an older game left on the phone is not yours
  const album = together ? new Album() : await new Album(inSlot(PHOTOS_KEPT, SHELF?.slot ?? 1)).open(!!INTENT?.fresh), notes = loadNotes(store);
  const finding = (dt: number) => {
    if (fly || down || asleep) return; if ((finds_ -= dt) <= 0) { finds_ = 0.5; const fresh = come(pois, found_, player); for (const p of fresh) found_.add(p.id); news.add(fresh.map((p) => p.name)); const mine = seen_[HERE]; if (mine && seeAt(mine, player.x, player.z)) uncovered++; }
    const say = news.update(dt, !hint.textContent && !using.now); if (say) say2(say);
  };
  let dark_: HTMLCanvasElement | null = null, darkAt = 0;
  const phonePlaces = (): PhoneMark[] => {
    const ids = [...found_], put = (id: string, name: string, x: number, z: number, what: PhoneMark['what']): PhoneMark => ({ id, name, x, y: valley.heightAt(x, z), z, what });
    return [...(home ? [put('home', 'You wake up here', home.x, home.z, 'home')] : []), ...pois.filter((p) => found_.has(p.id)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)).map((p) => put(p.id, p.name, p.x, p.z, 'place'))];
  };
  const phone = createPhone($('phone'), $('lens'), {
    time: () => clockText(land.clock.hour), day, hours: () => land.clock.hours, now: () => ({ day: day(), hour: land.clock.hour, town: TOWNS[HERE].name }), left: () => charge, plugged: charger, wrote: (all) => { keepNotes(store, all); }, tick: () => sounds.click(),
    places: phonePlaces,
    map: (c, at, picked, across) => { const mine = seen_[HERE]; if (mine && !KNOWN.has(HERE) && darkAt !== uncovered) { darkAt = uncovered; dark_ = darkOver(mine, (x, z) => valley.heightAt(x, z)); } drawMap(c, minimap.picture, at, phonePlaces(), picked, across, dark_); }, edge: LAND.size / 2,
    lens: (yes) => { release(); canvas.style.cursor = yes ? 'none' : ''; if (yes) { phone.tips(hands.pad ? `${padName('RT', hands.sony)} to take. ${padName('LB', hands.sony)} and ${padName('RB', hands.sony)} to zoom. ${padName('B', hands.sony)} to go back` : 'Click to take. Wheel to zoom. Right click to go back'); grab(); } else if (phone.out) freeMouse(); },
  }, album, notes);
  inHand = () => phone.out || mateMenu.on;
  /** The mouse belongs to the game again. A browser may say no for a moment after Esc, so it asks for a while, and then the menu comes up. */
  const grab = () => {
    if (padIn || locked()) return; const till = performance.now() + 1800; grabbing = till;
    const ask = () => { if (locked() || grabbing !== till) return; if (performance.now() >= till) { grabbing = 0; if (phone.lens) phone.back(); return shift(); } void canvas.requestPointerLock()?.catch?.(() => { setTimeout(ask, 200); }); };
    ask(); setTimeout(ask, 1850);
  };
  const stow = () => { if (!phone.out) return; phone.hide(); release(); canvas.style.cursor = 'none'; grab(); };
  const takeOut = () => {
    if (down || asleep || fly || fitting || leaving || using.now || player.climbing !== null) return;
    if (ride) return say2(charge > 0 ? `Your phone is at ${percent(charge)}${ride.engine ? ' and charging' : ''}. Get out to use it` : DEAD);
    if (carry) return say2(`Set the ${NATURE[carry.kind].name} down first`); if (charge < 0.5) return say2(DEAD);
    built!.close(); takeIn(); release(); if (torch.on && !isGun(arms.id)) torch.flick(); // it needs that hand
    phone.show(); steps.spend(); presses.spend(sticks.down); canvas.style.cursor = ''; freeMouse();
  };
  const onPhone = (a: Action, code: string) => {
    if (a === 'crouch' && code) tapped.add(a); if (!phone.lens) return;
    if (a === 'fire' || a === 'search') { if (album.full) return phone.took(false, 'The phone is full. Delete a photo first'); snapping = true; }
    else if (a === 'aim' || a === 'pack' || (a === 'crouch' && !code)) { phone.back(); presses.spend(sticks.down); } else if (a === 'swap') phone.nearer(code === 'WheelDown' ? -1 : 1); else if (!code && (a === 'melee' || a === 'heal')) phone.nearer(a === 'melee' ? 1 : -1);
  };
  /** A small picture of where you are, for the page with your games: soon after you begin, when you stop, and now and then. */
  const portrait = () => { snapAt = performance.now() + 120000; try { const c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d', { willReadFrequently: true })!, k = Math.max(320 / canvas.width, 180 / canvas.height), w = canvas.width * k, h = canvas.height * k; g.drawImage(canvas, (320 - w) / 2, (180 - h) / 2, w, h); shot_ = c.toDataURL('image/jpeg', 0.72); } catch { /* then it keeps the one it had */ } };
  /** The picture that has just been drawn is the photo. */
  const develop = () => {
    snapping = false; if (!phone.lens || album.full) return; moment('photo');
    const c = document.createElement('canvas'), when = { day: day(), hour: land.clock.hour, town: TOWNS[HERE].name }; c.width = 960; c.height = Math.round((960 * canvas.height) / canvas.width);
    const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(canvas, 0, 0, c.width, c.height); charge = Math.max(0, charge - SHOT); sounds.click();
    c.toBlob((b) => { if (b) void album.add(when, b).then((ok) => phone.took(true, ok ? '' : 'This browser will not keep it once you close the page')); }, 'image/webp', 0.86);
  };
  const phoning = (dt: number) => {
    const on_ = playing() || live.on, wired = charger(); if (on_ && !tools.power) charge = after(charge, dt, phone.lens ? 'camera' : phone.out ? 'screen' : 'off', wired);
    if (!wired) toldCharge = false; else if (on_ && !toldCharge && charge < 95 && !hint.textContent) { toldCharge = true; say2(`Your phone is charging. ${percent(charge)}`); }
    if (phone.out && charge <= 0) { stow(); say2(DEAD); } else if (phone.out && (down || asleep || ride || fly || fitting)) stow();
    if (playing()) finding(dt);
    phone.update(on_ ? dt : 0, steady.matches);
  };
  const release = () => { ring.shut(); pressing.drop(); grip.drop(); keys.clear(); tapped.clear(); stays.aim = false; stays.lean = 0; };
  /** Starts and stops building. */
  /** Opened by the test tools, until the game is closed. */
  let unlocked_ = false; const locked_ = () => !BUILDING && !unlocked_;
  const building = () => {
    if (built!.on) return built!.close(); if (locked_()) return say2('Building is locked for now. Live in what you find');
    if (ride || fly || down || asleep || fitting || using.now) return;
    if (carry) return say2(`Set the ${NATURE[carry.kind].name} down first`);
    built!.open(player.yaw); stays.aim = false; stays.lean = 0;
  };
  /** What they do while you look for a place for something you carry. */
  const puts = (a: Action, code: string): boolean => {
    if (a === 'search' || a === 'fire') { keys.delete(code); const said = mover.put(); if (!mover.on) using.touch('put'); if (said) say2(said); } else if (a === 'aim') { keys.delete(code); mover.stop(); sounds.scuff(); } else if (a === 'swap') { mover.turn(code === 'WheelUp' ? -1 : 1); sounds.click(); }
    else return ['reload', 'bash', 'melee', 'pistol', 'shotgun', 'heal', 'eat', 'medicine', 'make', 'build'].includes(a); return true;
  };
  /** What the buttons do while you build. False: they do what they always do. */
  const builds = (a: Action, code: string): boolean => {
    const b = built!; if (!b.on) return false;
    if (a === 'fire') b.put(); else if (a === 'reload' || (a === 'aim' && b.book)) b.menu(); else if (a === 'aim') { if (!b.down()) unmake(a); } else if (a === 'swap') b.turn(code === 'WheelUp' ? -1 : 1); else if (b.book) return a !== 'pack' && a !== 'map' && a !== 'craft';
    else if (a === 'make') b.snap(); else if (a === 'bash') b.copy(); else if (a === 'search') return b.plans.length > 0 && b.hammer(camera.position);
    else if (a === 'leanLeft' || (a === 'melee' && !code)) b.skin(); else if (a === 'leanRight' || (a === 'heal' && !code)) b.paint(); else if (a === (code ? 'heal' : 'medicine')) b.change(); else if (a === (code ? 'crawl' : 'eat')) { if (code && on('run')) b.again(); else b.undo(); } else if (a === 'phone' && !code) b.again(); else return a === 'melee' || a === 'pistol' || a === 'shotgun';
    return true;
  };
  const press = (code: string) => { if (built!.on && /^Digit[1-9]$/.test(code)) return built!.slot(Number(code.slice(5)) - 1); const a = actionOf(settings.binds, code); if (a) does(a, code); };
  /** `code`: the key it came from, or nothing from a controller. */
  const does = (a: Action, code = '') => {
    if (ring.on && (a === 'fire' || a === 'aim' || a === 'swap' || a === 'bash')) { // a click takes what you point at; in the middle it brings up their page
      keys.delete(code); if (a === 'fire') { const o = ring.shut(); if (o) pickOrder(o); else talkTo(); } else if (a === 'aim') ring.shut(); return;
    }
    if (mateMenu.on) { // it has the numbers and the arrows, and you walk with the others
      if (a === 'search' || (a === 'fire' && !code)) return mateMenu.take(); if (a === 'call' || a === 'aim') return shutMenu(); if (a !== 'pack' && a !== 'map' && a !== 'craft' && a !== 'phone' && a !== 'build') return; shutMenu(a === 'build');
    }
    if (a === 'phone') return phone.out ? stow() : takeOut();
    if (phone.out) return onPhone(a, code);
    if (waking_ && a === 'swap') { waking_.i += code === 'WheelUp' ? -1 : 1; return; }
    if (mover.on && puts(a, code)) return;
    if (a === 'build') return building();
    if (builds(a, code)) return;
    tapped.add(a);
    if (fitting) return; // the vehicle menu has the keys
    if (a === 'fire') { if (calmMate()) return talkTo(); shotAt = performance.now(); } // a click on them, not a shot past them, and never in a fight
    if (a === 'leanRight' && ride) return getOut();
    if (a === 'swap' && ride?.wiring) return;
    if (a === 'crouch' && ride) return code ? swapView() : nextView();
    if (a === 'run' && !code) dash = !dash;
    if (a === 'swap' && out() && code.startsWith('Wheel')) return outside.zoom(code === 'WheelDown' ? 1 : -1);
    if (a === 'double' && ride) return;
    if (a === 'fire') wants.fire = true;
    if (a === 'reload') wants.reload = true;
    if (a === 'swap') { const b = bed(), many = atHand() ?? (corpse() || spot() || b || carry ? null : downed()); if (many ? many.list.length > 1 : performance.now() - offered_ < 250) turn_++; else if (b && jobAt(b) === 'plant' && pack.seeds().length > 1) sow = (pack.seeds().indexOf(seed()!) + 1) % pack.seeds().length; else wants.swap = true; } // at an empty planter it changes the seeds
    if (a === 'bash') wants.bash = true;
    if (a === 'shotgun' && !arms.shotgun) say2('No shotgun or rifle yet'); else if (a === 'pistol' || a === 'shotgun') wants.pick = a;
    if (a === 'melee') { if (pack.blades().length) wants.pick = a; else say2('No knife or axe yet'); }
    if (a === 'aim') stays.aim = !stays.aim;
    if (a === 'leanLeft' || a === 'leanRight') { const way = a === 'leanLeft' ? -1 : 1; stays.lean = stays.lean === way ? 0 : way; }
    if (a === 'search') { // held, it takes apart what you look at
      if (using.now) { tapped_ = performance.now(); return; } const it = apartAt(); if (it && !it.no) { onward = false; grip.start(a); } else if (it && !taps()) say2(it.no!); else search();
    }
    if (a === 'heal') patch();
    if (a === 'eat' || a === 'medicine') patch(a);
    if (a === 'make') bedroll();
    if (a === 'drop') { const said = dropHeld(); if (said) say2(said); }
    if (a === 'light' && ride) { if (ride.own && ride.engine && !down) { lights.flick(isNight(land.clock.hour)); sounds.click(); } return; }
    if (a === 'light' && !ride && !down && !asleep && !fly && !fitting) { torch.flick(); sounds.click(); }
    if (a === 'call' && !down && !asleep && !fly) { if (canTalk()) pressing.start(a); else say2(order()); }
    if (a === 'double') double();
    if ((a === 'map' || a === 'pack' || a === 'craft') && !down && !asleep) {
      if (a === 'craft') halves?.want(atBench_() ? 'table' : fireBy([...fires, ...stoves()], player) || campAt('campfire', player) ? 'cook' : 'hand');
      menu.want(a === 'map' ? 'map' : a === 'craft' ? 'craft' : 'gear', a === 'map' ? '' : a === 'craft' ? '#craft .tile.on' : '#gear .cell:not(.empty)'); pause(); }
    if (MODS.includes(a) && !TEST_KEYS) return;
    if (a === 'travel') goTo((placed = (placed + 1) % STOPS.length));
    if (a === 'later') land.setHour((land.clock.hour + 3) % 24);
  };
  window.addEventListener('keydown', (e) => {
    if (writing(e.target) && e.code !== 'Tab') return; // a label
    if (settings.binds.speed.includes(e.code) && e.code) { e.preventDefault(); if (!e.repeat) meter.test(); return; }
    if (mateMenu.on) {
      const way = /^Arrow(Up|Down|Left|Right)$/.exec(e.code)?.[1], n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1]; if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) shutMenu(); return; }
      if (way || n) { e.preventDefault(); byHand(false); mateMenu.go(n ? Number(n) : (way as 'Up')); return; } if (/^(Space|Enter|NumpadEnter)$/.test(e.code)) { e.preventDefault(); if (!e.repeat) mateMenu.take(); return; }
    }
    if (phone.out && !phone.lens) { // its page has these keys, and you walk with the others
      if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat && !phone.back()) stow(); return; }
      const way = /^Arrow(Up|Down|Left|Right)$/.exec(e.code)?.[1]; if (way) { e.preventDefault(); phone.button(way as 'Up'); return; }
      if (/^(Tab|Space|Enter|NumpadEnter)$/.test(e.code)) return;
    } else if (phone.lens && e.code === 'Escape') { e.preventDefault(); phone.back(); return; }
    if (!playing()) { // the key that opened your pack or the map shuts it, on any other tab it goes there, and Esc is always the way back to the game
      const a = actionOf(settings.binds, e.code), to = a === 'pack' ? 'gear' : a === 'map' || a === 'craft' ? a : a === 'call' ? 'mate' : null, own = (to !== null && menu.at === to) || ((a === 'pack' || a === 'search') && atOpened()), esc = e.code === 'Escape' && performance.now() - mouseOut > 350;
      if (!menu.started || e.repeat || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
      if (own || esc) { e.preventDefault(); enter(); } else if (to) { e.preventDefault(); menu.turn(to); } else if (a === 'drop' && menu.at === 'gear') { e.preventDefault(); gearPage.letGo(true, e.timeStamp); }
      return;
    }
    if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat && performance.now() - mouseOut > 350 && !escOut()) toMenu(); return; } // in a window the browser takes it, and the mouse with it: `pointerlockchange`
    if (padIn && !locked() && !hands.pad && e.isTrusted) regain();
    byHand(false); if (asking_ && /^(Key[YN]|Enter|NumpadEnter)$/.test(e.code) && !e.ctrlKey && !e.metaKey) { e.preventDefault(); if (!e.repeat) answer(e.code !== 'KeyN'); return; }
    if ((!e.ctrlKey && !e.metaKey) || strays(e)) e.preventDefault(); // Tab, Alt, F1 and the like belong to the game while it has the mouse
    keys.add(e.code);
    if (!e.repeat) press(e.code);
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.code); if (settings.binds.drop.includes(e.code)) gearPage.letGo(false, e.timeStamp); });
  window.addEventListener('blur', () => { release(); if (phone.out || mateMenu.on || grabbing) { phone.hide(); mateMenu.hide(); grabbing = 0; shift(); } if (padIn && !locked()) pause(); });
  document.addEventListener('mousedown', (e) => {
    if (phone.lens) { e.preventDefault(); byHand(false); if (!locked()) grab(); else press(`Mouse${e.button}`); return; }
    if (mateMenu.on) { byHand(false); e.preventDefault(); if (e.button || !$('talkmenu').contains(e.target as Node)) shutMenu(); return; }
    if (phone.out) { byHand(false); if (!$('phone').contains(e.target as Node)) { e.preventDefault(); stow(); } return; } if (playing() && !locked()) { byHand(false); wake(); void canvas.requestPointerLock()?.catch?.(() => {}); return; } if (playing()) { byHand(false); e.preventDefault(); keys.add(`Mouse${e.button}`); press(`Mouse${e.button}`); } });
  document.addEventListener('mouseup', (e) => { keys.delete(`Mouse${e.button}`); if (playing() || e.button > 2) e.preventDefault(); }); // the side buttons would go back to the page before
  document.addEventListener('contextmenu', (e) => { if (playing()) e.preventDefault(); });
  let wheeled = 0;
  document.addEventListener('wheel', (e) => { if (playing() && e.deltaY && e.timeStamp - wheeled > (built!.on ? 70 : 250)) { wheeled = e.timeStamp; press(e.deltaY > 0 ? 'WheelDown' : 'WheelUp'); } }, { passive: true });
  document.addEventListener('mousemove', (e) => {
    if (!locked() || !playing() || fitting) return;
    if (built!.book) { byHand(false); return built!.point(e.movementX, e.movementY); }
    if (ring.on) { byHand(false); return ring.point(e.movementX, e.movementY); }
    if (Math.abs(e.movementX) + Math.abs(e.movementY) > 6) byHand(false);
    const { mouse, aimMouse } = settings.ways, speed = LOOK * mouse * (fly ? 1 : 1 + (aimMouse - 1) * gun.aim());
    turnBy((e.movementX * speed) / phone.zoom, (e.movementY * speed) / phone.zoom);
  });
  /** Look that far right and down (radians). */
  const turnBy = (x: number, y: number) => {
    if (fly) { turn.yaw -= x; turn.pitch -= y; } else if (out()) outside.look(x, y); else if (ride) { const { turned } = ride; turned.yaw = Math.max(-2.5, Math.min(2.5, turned.yaw - x)); turned.pitch = Math.max(-1.1, Math.min(1.1, turned.pitch - y)); } else player.look(x, y);
  };
  /** Playing does not need the mouse with a controller in hand. */
  let was = false;
  const shift = () => { if (playing() === was) return; was = !was; snapAt = was ? performance.now() + 4000 : 0; if (was) { opened = null; boxesDrawn.open(null); } presses.spend(sticks.down); steps.spend(); menuHeld = sticks.down.has('Menu'); release(); dash = false; say.textContent = ''; canvas.style.cursor = was ? 'none' : ''; if (playing()) begin(); turnOver(!playing()); menu.playing(playing(), () => { const t = goal(); return { note: tuner.note(), safe: safe(), horde: raid.on, hours: land.clock.hours, title: t?.title ?? '', more: t?.more ?? '', vitals: [['Health', health], ['Energy', needs.energy], ['Food', needs.food], ['Water', needs.water]] }; }); };
  document.addEventListener('pointerlockchange', () => {
    if (locked()) { grabbing = 0; entering = false; return shift(); }
    const esc = !ours && document.hasFocus() && !inHand() && !grabbing; ours = false; padIn = false; if (esc) mouseOut = performance.now();
    if (phone.lens && !grabbing) phone.back(); else if (esc && escOut()) { padIn = true; say2(REGAIN); } else if (esc) menu.want(TAB_ONE);
    shift();
  });
  /** The page is up that you opened by going to something. */
  const atOpened = () => opened !== null && menu.at === (opened === 'mate' ? 'mate' : 'stash');
  const pause = () => { padIn = false; freeMouse(); shift(); };
  /** The menu by Esc, or by the button for it: always on its first tab. */
  const TAB_ONE = tabs(TESTING)[0], toMenu = () => { menu.want(TAB_ONE); pause(); };
  /** Esc in the game: one step back out of whatever is open. False: nothing was, so it is the menu. */
  const escOut = (): boolean => {
    if (mover.on) { mover.stop(); return true; }
    const at = back({ wheel: ring.on, question: asking_ !== null, talk: mateMenu.on, phone: phone.out, building: built!.on, fitting: fitting !== null });
    if (at === 'wheel') release(); else if (at === 'question') answer(false); else if (at === 'talk') shutMenu(); else if (at === 'phone') { if (!phone.back()) stow(); } else if (at === 'building') { built!.back(); sounds.click(); } else if (at === 'fitting') closeFit(); else return false;
    return true;
  };
  /** You are in the game and the mouse is not: a browser says no to that for a moment after Esc. The next key or click gets it back. */
  const REGAIN = 'Click to look around'; let entering = false, asked = 0;
  const regain = () => { const now = performance.now(); if (now - asked < 250) return; asked = now; void canvas.requestPointerLock()?.catch?.(() => {}); };
  const loosely = () => { if (!entering) return; entering = false; if (locked()) return; padIn = true; shift(); if (!hands.pad) say2(REGAIN); };
  document.addEventListener('pointerlockerror', loosely);
  const wake = () => { void ambience.resume(); sounds.wake(); carSounds.wake(); gone_?.sounds.wake(); };
  const byHand = (pad: boolean, sony = hands.sony) => { if (pad === hands.pad && sony === hands.sony) return; Object.assign(hands, { pad, sony }); settings.maker(sony); menu.hands(pad ? (b) => padName(b, sony) : null); };
  /** Browsers keep the sound off until the page has been clicked or a key pressed, and a controller does not count everywhere. */
  window.addEventListener('keydown', () => { if (padIn) wake(); });
  const quietYet = () => navigator.userActivation?.hasBeenActive === false;
  let last_ = -1, buzzer: GamepadHapticActuator | null = null;
  const shake = (strong: number, weak: number, ms: number) => { if (!buzzer || !hands.pad || settings.ways.shake === 'off' || !playing()) return; try { void buzzer.playEffect('dual-rumble', { duration: ms, startDelay: 0, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) })?.catch(() => {}); } catch { /* this one cannot */ } };
  /** The buttons as they are now: on foot, aiming, at the wheel, under it, or at the vehicle menu. */
  const usual_ = () => (fitting ? FIT : ride ? (ride.wiring ? WIRES : settings.pad.truck) : on('aim') ? atEye(settings.pad.foot) : settings.pad.foot), binds = usual_, seatOf = () => (fitting ? 'fit' : ride ? (ride.wiring ? 'wires' : 'truck') : 'foot');
  const padding = (dt: number, now: number) => {
    now_ = now;
    const p = choose(navigator.getGamepads?.() ?? [], last_);
    if (!p) { if (last_ >= 0) { last_ = -1; buzzer = null; sticks = STILL; presses.spend(new Set()); dash = false; if (padIn) { pause(); say.textContent = 'The controller is not connected.'; } byHand(false); } return; }
    last_ = p.index; buzzer = p.vibrationActuator ?? null;
    sticks = read(p, settings.ways.dead);
    const { down } = sticks; if (moving(sticks)) byHand(true, isSony(p.id));
    if (!playing()) { // the menu has it
      const wants = settings.wants();
      if (wants === 'button') { const code = presses.code(dt, down); if (code) { settings.give(code); presses.spend(down); steps.spend(); } return; }
      const all = presses.fresh(down).filter((b) => !/^(Up|Down|Left|Right)$/.test(b)), way = steps.update(dt, sticks); if (way) all.push(way);
      if (wants === 'key') { if (all.length) settings.stop(); return; }
      if (Math.hypot(sticks.look.x, sticks.look.y) > 0.2) menu.stick(sticks.look.x * 900 * dt, sticks.look.y * 900 * dt);
      if (menu.at === 'gear' && down.has('X') !== padX_) gearPage.letGo((padX_ = !padX_));
      viaPad = true; for (const b of all) if (b === (settings.pad.foot.pack?.[0] ?? '') && (menu.at === 'gear' || atOpened())) enter(); else menu.button(b); viaPad = false;
      if (settings.wants()) presses.spend(down);
      return;
    }
    if (down.has('Menu') && !menuHeld) { menuHeld = true; if (mateMenu.on) return shutMenu(); if (phone.out) { presses.spend(down); return stow(); } return toMenu(); }
    menuHeld = down.has('Menu');
    if (mateMenu.on) { const all = presses.fresh(down).filter((b) => !/^(Up|Down|Left|Right)$/.test(b)), way = steps.update(dt, sticks); if (way) mateMenu.go(way as 'Up'); for (const b of all) { if (b === 'A' || b === 'X') mateMenu.take(); else if (b === 'B' || b === 'Y') shutMenu(); if (!mateMenu.on) { presses.spend(down); steps.spend(); return; } } return; }
    if (phone.out && !phone.lens) { const all = presses.fresh(down).filter((b) => !/^(Up|Down|Left|Right)$/.test(b)), way = steps.update(dt, sticks); if (way) all.push(way); for (const b of all) if (!phone.button(b)) stow(); if (!phone.out || phone.lens) { presses.spend(down); steps.spend(); } return; }
    if (asking_ && (down.has('A') || down.has('B')) && presses.fresh(down).some((b) => b === 'A' || b === 'B')) { presses.spend(down); return answer(down.has('A')); }
    const seat = seatOf(); if (seat !== seat_) { seat_ = seat; presses.spend(down); steps.spend(); dash = false; }
    for (const a of presses.update(dt, down, binds())) { does(a); if (!playing() || seatOf() !== seat) return; } // in or out: the rest is for the next look
    if (seat === 'fit' || seat === 'wires') { // the stick goes through them as well; the arrows were taken above
      const way = steps.update(dt, { ...sticks, down: new Set() }); if (way) tapped.add(({ Up: 'forward', Down: 'back', Left: 'left', Right: 'right' } as const)[way as 'Up']);
      if (seat === 'fit') return;
    }
    if (dash && !on('run') && (sticks.move.y > -0.5 || on('aim') || on('fire') || tapped.has('crouch') || tapped.has('crawl'))) dash = false;
    // looking round
    const { ways } = settings, foot = seat === 'foot' && !fly; let help = 1;
    if (foot && ways.help === 'on' && isGun(arms.id) && (sticks.look.x || sticks.look.y)) {
      let near: Vec | null = null;
      for (const one of horde.all) { if (!one.here || one.mind.state === 'dead') continue; const x = one.head.x - camera.position.x, y = one.head.y - 0.3 - camera.position.y, z = one.head.z - camera.position.z, far = Math.hypot(x, y, z) || 1, h = helpAt(Math.acos(Math.min(1, (x * ahead.x + y * ahead.y + z * ahead.z) / far)), far); if (h < help) { help = h; near = one.head; } }
      if (near && !clear(camera.position, near)) help = 1; // not through a wall
    }
    if (ring.on) return ring.stick(sticks.look.x, sticks.look.y);
    if (built!.book) { if (Math.hypot(sticks.look.x, sticks.look.y) > 0.15) built!.point(sticks.look.x * 900 * dt, sticks.look.y * 900 * dt); return; }
    const by = turning.update(dt, sticks.look, { speed: ways.stick, aimSpeed: ways.aimStick, aim: foot ? gun.aim() : 0, help, flip: ways.flip === 'on' });
    if (by.x || by.y) { turnBy(by.x * dt, by.y * dt); looked_ = 0; } else if (ride && !ride.wiring && hands.pad && !out() && (looked_ += dt) > 1 && Math.abs(ride!.drive.speed) > 2) { const { turned } = ride!, k = Math.exp(-dt * 4); turned.yaw *= k; turned.pitch *= k; } // eyes back on the road
  };
  const goIn = () => { if (viaPad) { padIn = true; shift(); if (quietYet()) say2('Click, or press any key, to turn the sound on'); return; } entering = true; void canvas.requestPointerLock()?.catch?.(loosely); };
  // the last of the loading goes on behind the title. If you are quicker than that, you wait for it a moment, or it would stop your first steps. The mouse is asked for at once: a few seconds after your click the browser says no.
  enter = () => {
    wake(); full.again();
    if (leftovers && !waits) { waits = true; say.textContent = 'Almost ready...'; void Promise.race([leftovers, new Promise((go) => setTimeout(go, 3000))]).then(() => { waits = false; leftovers = null; say.textContent = ''; shift(); }); }
    goIn();
  };
  /** "I am stuck": to the nearest ground with nothing in the way, further off each time it did not help. Never into a house you are not in. */
  let loose_: Moved | null = null; loosen = () => {
    enter(); if (ride) return say2('Get out of the truck first'); if (down || asleep || player.climbing !== null) return;
    getUp(); const n = stepsOut(loose_, player, performance.now() / 1000), feet = player.y, home = insideAt(player.x, player.z), clear = (x: number, z: number) => { const y = floorAt(x, z, feet + 0.6), s = insideAt(x, z); return Math.abs(y - feet) < 3 && (!s || s === home) && inWater(x, z) < 0.5 && push(x, z, 0.4, y) === null; };
    const to = looseAt(player, clear, NEAREST[n]) ?? looseAt(player, clear); if (!to) return say2('There is no free ground near you');
    loose_ = { ...to, n, t: performance.now() / 1000 }; putBack({ ...to, y: feet, yaw: player.yaw }); say2(n ? 'Moved further off' : 'Moved to free ground');
  };

  // the pause menu's tabs
  const inHome = (p: Pt) => insides.some((s) => homes.has(homeKey(s)) && within({ x: p.x, y: s.floor + 0.5, z: p.z }) === s);
  // the big map is built while the rest is still loading: once you play, it would take your pictures' time
  const mapModel = () => minimap.ready.then(() => createMapModel(renderer, minimap.picture.model, minimap.picture.ground, TOWNS[HERE])); /* it takes the small scene apart, so the round map has to have its picture first */ let early_: ReturnType<typeof mapModel> | null = mapModel(); early_.catch(() => {});
  const chart = createMapPage($('map'), () => { const made = early_ ?? mapModel(); early_ = null; return made; }, roadEnds(LAND.roads ?? [], LAND.size, GATES[HERE]), () => ({ pad: hands.pad ? `${padName('LT', hands.sony)} and ${padName('RT', hands.sony)}` : '', you: { x: player.x, y: player.y, z: player.z, yaw: player.yaw }, open: uncover(seen_, travelled), marks: [
    ...GATES[HERE].map((g) => ({ x: g.x, y: valley.heightAt(g.x, g.z), z: g.z, what: 'place' as const, name: `To ${TOWNS[g.to].name}` })),
    ...LAND.viewpoints.filter((v) => KNOWN.has(HERE) || found_.has(poiId(HERE, v.pos))).map((v) => ({ x: v.pos.x, y: valley.heightAt(v.pos.x, v.pos.z), z: v.pos.z, what: 'place' as const, name: v.name })),
    ...trucks.filter((t) => t.car.wired).map((t) => ({ x: t.car.x, y: valley.heightAt(t.car.x, t.car.z), z: t.car.z, what: 'truck' as const, name: 'Your truck' })),
    ...bags.filter((b) => !loose(b)).map((b) => ({ x: b.x, y: b.y, z: b.z, what: 'bag' as const, name: theirBags.has(b) ? (b.spare ? `Things ${NAME} left` : `${NAME}'s bag`) : b.spare ? 'Things you left' : 'Your bag' })),
    ...insides.filter((s) => homes.has(homeKey(s))).map((s) => ({ ...heart(s), y: s.floor, what: 'home' as const, name: `${homeName(s)}${home && within({ x: home.x, y: s.floor + 0.5, z: home.z }) === s ? '. You wake up here' : ''}` })),
    ...rolls.filter((r) => !inHome(r)).map((r) => { const wake = home !== null && Math.hypot(r.x - home.x, r.z - home.z) < 3; return { x: r.x, y: r.y, z: r.z, what: wake ? 'home' as const : 'bed' as const, name: wake ? 'You wake up here' : 'Your bedroll' }; }),
    ...(home && !inHome(home) && !rolls.some((r) => Math.hypot(r.x - home!.x, r.z - home!.z) < 3) ? [{ x: home.x, y: floorAt(home.x, home.z), z: home.z, what: 'home' as const, name: 'You wake up here' }] : []),
  ] }), TOWNS[HERE]); // nobody else is on it: you see each other on the round map only (Chris, Dec 30, 2026)
  menu.fill('map', { show: chart.show, stick: chart.pan, zoom: chart.zoom, home: chart.home });
  menu.fill('goals', createGoalsPage($('goals'), () => { aim(); return { done: done_, now: nextGoal(done_), hordes, day: day(), extra: extraPlaces(hordes) }; }));
  const gearPage = createGearPage($('gear'), thumbs, () => ({ stacks: pack.stacks, places: pack.places, hour: land.clock.hours, keys: { eat: keyFor('eat'), medicine: keyFor('medicine') }, note: `Pick food, medicine or a blade to use it. ${hands.pad ? padName('X', hands.sony) : keyFor('drop')} to drop something, hold for more.`, use: useOne, sort: (how) => sort(pack, how), drop: dropOne, noDrop,
    held: [...arms.guns().map((id): [string, string] => [GUN_NAMES[id], `${arms.ammo[id]} loaded, ${arms.spare[id]} spare`]), ['To hit with', pack.blades().map((b) => MELEE[b].name).join(', ') || 'Only the gun in your hand']] })); menu.fill('gear', gearPage);
  menu.fill('arms', createArmsPage($('arms'), thumbs, () => ({ rack, pack, mine: [...arms.guns(), ...pack.blades()], held: arms.id, bench: benchHere(), fit: refit })));
  bar.at('pictures'); const stills = await takePictures(renderer, ([['campfire', 'campfire'], ['storage_chest', 'storage_chest'], ['prep', 'table_rustic'], ['craft_table', 'workbench_metal']] as const).map(([n, what]): [string, Object3D] => { const g = new Group(), one = camps.copy(what)!; one.position.set(0, 0, 0); one.rotation.set(0.45, -0.6, 0); g.add(one); return [n, g]; }).concat(STAND_IDS.filter((id) => id !== 'wood_box').map((id) => [id, ((g, one) => { one.rotation.set(0.3, -0.55, 0); return g.add(one); })(new Group(), new Group().add(id === 'snare' ? snareModel() : id === 'tent' ? tentModel((w) => camps.copy(w)) : id === 'rain_barrel' || id === 'drying_rack' ? camps.copy(id) : id === 'planter_box' ? garden.empty() : furnMesh(id, wornNow_, shapes_)))])));
  const craftPage = (at: 'hand' | 'table') => (root: HTMLElement) => createCraftPage(root, () => {
    /** At a table what you need comes out of its boxes as well. */ const pack = at === 'table' ? reach_() : myPack();
    const pack_ = pack, needOf = (n: Partial<Record<ItemId, number>>, from: Pack) => (Object.entries(n) as [ItemId, number][]).map(([id, k]) => ({ name: ITEMS[id].name, pic: thumbs.css(id), need: k, have: from.count(id) })), need = (n: Partial<Record<ItemId, number>>) => needOf(n, pack), tool = (id: ItemId) => ({ name: ITEMS[id].name, pic: thumbs.css(id), need: 1, have: pack.count(id), tool: true });
    /** Made, and it stands in front of you: back to the game, so you see it. */
    const placed = (make: () => string) => () => { const all = () => fires.length + boxes.length + placed_.length + rolls.filter((r) => r.cans).length + (power.g ? 1 : 0), n = all(), said = make(); if (all() > n) { enter(); say2(said); } return said; };
    const all: Craftable[] = [
      ...pack.stacks.filter((s) => isWhole(s.id)).map((s, i): Craftable => ({ id: `${s.id} ${i}`, label: s.kept?.label ? `${ITEMS[s.id].name}: ${s.kept.label}` : ITEMS[s.id].name, does: 'Put it down', group: 'You carry', about: 'You picked it up whole. Put it down wherever you like.', pic: s.id === 'whole_cans' ? thumbs.css('can') : thumbs.css(s.id), needs: need({ [s.id]: 1 }), ready: true, act: () => useOne(s) })),
      { id: 'fire', label: 'Campfire', group: 'For camp', about: 'A cast iron pan sits right in the embers and cooks one thing at a time. With the grate of an old barbecue it has four places. Boil water, and keep warm.', pic: stills.get('campfire') ?? null, needs: need(FIRE_NEEDS), ready: has(pack, FIRE_NEEDS), act: placed(makeFire) },
      { id: 'roll', label: 'Makeshift bedroll', group: 'For camp', about: `For when your own sleeping bag is gone, or for a second camp. Half as good as a bed. ${keyFor('make')} lays it out.`, pic: thumbs.css('bedroll'), needs: need(ROLL_NEEDS), ready: canMake(pack), act: makeRoll },
      { id: 'cans', label: 'Cans on a string', group: 'For camp', about: 'They rattle when the dead come near your bedroll.', pic: thumbs.css('can'), needs: need(CANS_NEED), ready: has(pack, CANS_NEED), act: placed(makeCans) },
      ...(pack.count('generator') ? [{ id: 'power', label: 'Generator', does: 'Set it down', group: 'For camp', about: 'A work light and a lot of noise. One propane tank off a grill is about a night of it, and every one of the dead near it comes to look.', pic: thumbs.css('generator'), needs: need({ generator: 1 }), ready: true, act: placed(setPower) }] : []),
      ...RECIPE_IDS.map((id) => { const it: Handmade = RECIPES[id], any = it.any, best = any?.of.find((i) => pack.count(i)) ?? any?.of[0];
        return { id, label: it.label, ...SAID[id], pic: thumbs.css(it.gives.id), needs: [...need(needsOf(pack, it)), ...(any ? [{ name: any.name.replace(/^a /, '').replace(/^./, (c) => c.toUpperCase()), pic: thumbs.css(best!), need: 1, have: any.of.reduce((n, i) => n + pack.count(i), 0) }] : []), ...(it.tool ? [tool(it.tool)] : [])], ready: canCraft(pack, id), act: () => { const { made, say } = craft(pack, id); if (made) { if (it.tool === 'hammer') sounds.clank(0.3); else sounds.scuff(); if (id === 'planks') did('planks'); } return say; } }; }),
      { id: 'grease', label: 'Grease a blade', does: 'Grease it', group: 'Tools', about: `Tallow, rubbed on a stone axe or a stone pickaxe. For the next ${GREASE.blows} blows it wears half as fast.`, pic: thumbs.css('tallow'), needs: [...need({ tallow: 1 }), { name: 'Stone axe or stone pickaxe', pic: thumbs.css('stoneaxe'), need: 1, have: GREASED.reduce((n, i) => n + pack.count(i), 0), tool: true }], ready: pack.count('tallow') > 0 && !!dryBlade(pack), act: () => { const s = grease(pack); if (!s) return pack.count('tallow') ? 'There is enough tallow on it already' : 'You need tallow'; sounds.scuff(); return `Greased: ${ITEMS[s.id].name}`; } },
      ...TABLE_IDS.map((id): Craftable => ({ id, label: TABLES[id].label, group: 'Tables', about: { prep: 'A plain wood table with a board, a hand grinder, a mortar and a bowl. Everything food goes through before the fire.', craft_table: 'A heavy top, a vice and drawers down one side. Here you make tools, nails, a fire barrel and more.' }[id], pic: stills.get(id) ?? null, needs: [...need(TABLES[id].needs), tool('hammer')], ready: has(pack, TABLES[id].needs) && pack.count('hammer') > 0, does: 'Pick a spot for it', starts: 'Mark it out and begin', act: markOut(id) })),
      ...STAND_IDS.map((id): Craftable => { const { label, needs, group, about, hand }: Stand = STANDS[id], pack = id === 'tent' ? forTent() : pack_, need = (n: Partial<Record<ItemId, number>>) => needOf(n, pack); return { id, label, group, about, pic: stills.get(id === 'wood_box' ? 'storage_chest' : id) ?? null, needs: [...need(needs), ...(hand ? [] : [tool('hammer')])], ready: has(pack, needs) && (!!hand || pack.count('hammer') > 0), does: 'Pick a spot for it', starts: 'Mark it out and begin', act: markOut(id) }; }),
    ], bench = atBench_(), atIt = (c: Craftable) => (c.id in STANDS && !(STANDS[c.id as StandId] as Stand).hand && !(STANDS[c.id as StandId] as Stand).anywhere) || (c.id in RECIPES && !!(RECIPES[c.id as RecipeId] as Handmade).table);
    return at === 'hand' ? all.filter((c) => !atIt(c)) : all.filter(atIt).map((c) => (bench ? c : { ...c, ready: false, starts: undefined, why: 'Stand at a crafting table' }));
  }, at === 'hand' ? 'Made by hand' : 'Made at a crafting table');
  const atBench_ = () => craftsAt() !== null;
  halves = createHalves($('craft'), [{ id: 'hand', name: 'By hand', fill: craftPage('hand') }, { id: 'table', name: 'At a table', fill: craftPage('table') }, { id: 'cook', name: 'Cooking', fill: (root) => createCookPage(root, thumbs, () => {
    const mine = fireBy([...fires, ...stoves()], player), camp = campAt('campfire', player), now = land.clock.hours, lit_ = mine && burns(mine, now) ? mine : null, at = lit_ ?? (camp && { x: camp.x, y: valley.heightAt(camp.x, camp.z), z: camp.z }), where_ = at && underOf(lit_ ?? camp!), name = lit_ && 'id' in lit_ ? furn((lit_ as unknown as Placed).id).name.toLowerCase() : 'campfire';
    const room = (id: MealId) => { const { where } = DISHES[id]; if (!where_) return where === 'pot' ? Math.floor(POT / bowlsOf(id)) : 4; const more = where === 'pot' && dishesAt(dishes, where_).find((d) => d.id === id && roomIn(d) > 0); if (more) return roomIn(more); const n = freeFor(dishes, where_, where_.kind, id).length; return where === 'grate' && !inPan(where_.kind) ? n : n ? perPlace(id, inPan(where_.kind)) : 0; };
    const lacks = (id: MealId) => { if (!where_ || (DISHES[id].where === 'pot' && dishesAt(dishes, where_).some((d) => d.id === id && roomIn(d) > 0))) return ''; const pot_ = DISHES[id].where === 'pot'; return needsGrate(id) && inPan(where_.kind) ? 'Too big for a pan. It needs a fire with a grate' : where_.kind === 'bare' && pot_ ? 'A pot needs a grate. They lie in old barbecues in backyards' : hasIron(where_.kind, id) ? '' : pot_ ? 'You need an iron pot. Look in kitchens' : 'You need a cast iron pan. Look in kitchens'; };
    return { pack, known: recipes_, fire: at && name, stove: where_?.kind === 'stove', room, lacks, cook: (id, n, extras) => {
      if (!where_) return 'Stand at a fire to cook'; const more = DISHES[id].where === 'pot' && dishesAt(dishes, where_).find((d) => d.id === id && roomIn(d) > 0); if (more) { if (!addTo(more, n, pack, extras)) return 'Something is missing'; if (!lit_ && camp) { lit.set(camp, Math.max(lit.get(camp) ?? 0, now + 1)); camps.burn(camp, true); } dished(); letGo(); enter(); say2(`More ${DISHES[id].name.toLowerCase()} in the pot`); return ''; } const each = perPlace(id, inPan(where_.kind)), free = freeFor(dishes, where_, where_.kind, id), look_ = lookedAt(eye_(), ahead_(), free.map((i) => placeOn(where_, where_.kind, i)), 0.17), places = look_ > 0 ? [free[look_], ...free.filter((_, i) => i !== look_)] : free, on: Dish[] = [];
      for (let left = n; left > 0 && on.length < places.length; left -= each) { const d = onIron(where_, id, Math.min(each, left), places[on.length], extras); if (!d) break; on.push(d); } if (!on.length) return 'Something is missing';
      if (!lit_ && camp) { lit.set(camp, Math.max(lit.get(camp) ?? 0, now + 1)); camps.burn(camp, true); } dishes.push(...on); dished(); letGo(); enter(); say2(`On the ${name}: ${DISHES[id].name.toLowerCase()}${settings.ways.bar === 'on' ? '. Take it off when it is done' : ''}`); return '';
    } };
  }) }]);
  menu.fill('craft', halves);
  /** Something left your pack: if it was in your hand, the pistol takes its place. */
  /** Takes what fits. The rest lies at your feet, not lost. True if all of it fitted. */
  const take = (stacks: Stack[]): boolean => { for (const s of stacks) if (s.mix) thumbs.css(s.id, s.mix); /* so its picture is there when you look */ const rest = stacks.map((s) => ({ ...s, n: pack.add(s) })).filter((s) => s.n > 0); if (!rest.length) return true; spill(bags, rest, { x: player.x, y: player.y, z: player.z }); bagsDrawn.show(bags); return false; }, FULL_ = '. Your pack is full, so the rest is at your feet';
  const letGo = () => { arms.keep(); sounds.scuff(); };
  const stash_ = createCardPage($('stash'), () => {
    const s = mine_(), near = nearestHome(homes, insides, player), box = opened === 'house' ? null : opened === 'mate' ? boxHere() : opened ?? boxHere(), bench = box && 'id' in box && (box as unknown as Placed).more ? (box as unknown as Placed) : null, tab: Tab | 'craft' = bench && tab_ !== 'craft' && bench.more![tab_] ? tab_ : 'craft', kept = (bench && tab !== 'craft' ? bench.more![tab] : box?.pack) ?? (s && homes.get(homeKey(s))!);
    if (!kept) return { title: near ? homeName(near) : 'Nothing to open here', text: `${near ? `Your things are safe there, ${whereTo(player, heart(near))}. Go inside to get at them. ` : 'Shut the doors of a house and sleep there until morning. Then it is yours, and its cupboards keep your things. '}You can also make baskets, crates and boxes on the Crafting tab, and put them wherever you like.`, facts: [], groups: [] };
    const moved = (n: number, did: string, none: string) => { if (!n) return none; letGo(); return `${did} ${n} ${n === 1 ? 'thing' : 'things'}`; };
    const look_ = bench && homeOf(bench), goes = (id: ItemId) => (tab === 'craft' ? null : refuses(tab, id));
    return { title: box ? boxName(box) : homeName(s!), facts: [], text: tab === 'upkeep' ? `${saidDays(look_?.left ?? 0)}. ${Object.keys(look_?.load ?? {}).length ? `One load keeps the place up for ${RING.days} days: ${(Object.entries(look_!.load) as [ItemId, number][]).map(([id, n]) => told({ id, n })).join(', ')}. Nothing you make takes from it.` : 'Board up a window or build something in the ring.'}` : tab === 'tools' ? 'Each tool hangs over its own outline on the board.' : tab === 'small' ? 'For small things you would lose anywhere else.' : 'What you keep here stays here when you die.',
      ...(bench ? { tabs: (['upkeep', 'craft', 'tools', 'small'] as const).filter((t) => t === 'craft' || bench.more![t]).map((t) => ({ label: TABS[t], on: t === tab, act: () => { tab_ = t; } })) } : {}),
      ...(box ? { label: { value: box.label, most: LETTERS, set: (v: string) => { box.label = written(v); boxesDrawn.show(tagged()); return boxName(box); }, guess: () => { const was = nameFor(kept.stacks); if (was) box.label = was; boxesDrawn.show(tagged()); return was ? '' : 'There is nothing in it yet'; } } } : {}),
      groups: box && opened === box ? [...(tab === 'craft' ? [{ name: 'A crafting table in the same camp', acts: [{ label: 'Pull', on: !box.shut, act: () => { delete box.shut; return 'It may take what it needs out of here'; } }, { label: "Don't pull", on: !!box.shut, act: () => { box.shut = true; return 'It takes nothing out of here'; } }] }] : []), { name: 'id' in box ? `The ${furn((box as Placed).id).name.toLowerCase()}` : 'The box', acts: [
        { label: 'Pick it up', act: () => { const m = boxMine(box), said = mover.lift(m); if (mover.there(m)) return said; opened = 'house'; enter(); say2(said); return ''; } },
        { label: 'Take it apart', act: () => { const m = boxMine(box), no = mover.stops(m), bare = apartOf(m), tool = toolFor(bare.tool, (id) => pack.count(id)); if (no) return no; if (tool === null) return `You need ${NEEDS[bare.tool]} for that`; opened = 'house'; enter(); toWork({ p: asProp(m), strip: withTool(bare, tool), tool, at: { x: m.p.x, y: m.p.y + 0.3, z: m.p.z } }, null); return ''; } },
      ] }] : [],
      trade: { keys: { eat: keyFor('eat'), medicine: keyFor('medicine') }, shut: down ? 'Not now.' : '', pick: 'Choose something to move it.', allText: 'Move all of it', acts: [
        { label: 'Put away what matches', act: () => moved(matching(pack, kept), 'Put away', 'Nothing in your pack matches what is here, or there is no room') },
        { label: 'Take everything', act: () => moved(everything(kept, pack), 'You take', kept.stacks.length ? 'Your pack is full' : 'There is nothing to take') },
      ], packs: [
        { name: 'Your pack', stacks: pack.stacks, places: pack.places, sort: (how) => sort(pack, how), give: (i, all) => { const { id } = pack.stacks[i], no = goes(id); if (no) return no; const n = hand(pack, kept, i, all); if (!n) return 'No room left here'; ringed_ = 0; letGo(); return `Put away: ${told({ id, n })}`; } },
        { name: box && 'id' in box ? `In the ${furn((box as Placed).id).name.toLowerCase()}` : box ? 'In the box' : 'Kept here', stacks: kept.stacks, places: kept.places, sort: (how) => sort(kept, how), give: (i, all) => { const { id } = kept.stacks[i], n = hand(kept, pack, i, all); if (!n) return 'Your pack is full'; sounds.scuff(); return `You take: ${told({ id, n })}`; } },
      ] } };
  }, thumbs);
  menu.fill('stash', stash_);
  const matePage = createMatePage($('mate'), () => {
    if (together) return { title: together.room.peer ? NAME : 'Nobody yet', nobody: together.room.peer ? 'Played by somebody else. You see each other, and the same town. Put things in a storage box to share them: handing them over comes later.' : roomLine() };
    const { mind } = friend, far = Math.round(offMate()), low = mind.down !== null, out = mind.trip !== null;
    if (!mind.met) return { nobody: `Somebody is waiting ${HERE === 'concrete' ? 'near the old bridge' : 'by the highway where you came in'}. Walk up to them and ask them to come along.` };
    return {
      name: NAME, picture: `${import.meta.env.BASE_URL}assets/players/${other(who)}.webp`, health: Math.round(mind.health),
      facts: [['Now', `${mateDoing(mateNow_())}${friend.aboard || friend.trek || out || low || far < 8 ? '' : `, ${far} m away`}`], ['Feels', FEELS[mind.mood]], ['Pack', `${placesIn(mind.pack.stacks)} of ${mind.pack.places}`]],
      says: low || out ? '' : advise(lookOver(true))[0].say, cols: low ? [] : columnsOf(mateState(), true),
      trade: { keys: { eat: keyFor('eat'), medicine: keyFor('medicine') }, shut: low ? `Help ${NAME} up first, then you can hand things over.` : friend.aboard || (!friend.trek && far <= 4) ? '' : `Get closer to ${NAME} to see their pack and hand things over.`, acts: [{ label: 'Give me what you can spare', act: giveMe }, { label: 'Put down what you can spare', act: layDown }], packs: [
        { name: 'Your pack', stacks: pack.stacks, places: pack.places, sort: (how) => sort(pack, how), give: (i, all) => { const s = pack.stacks[i], some = Math.min(all ? s.n : 1, carries(mind.pack, s.id)), n = some > 0 ? handOver(pack, mind.pack, s, some) : 0; if (!n) return mind.pack.room(s.id) ? `${NAME} keeps the last ${KEPT_FREE} places free for food and bandages` : `${NAME}'s pack is full`; arms.keep(); sounds.scuff(); return `${NAME} takes: ${told({ id: s.id, n })}`; } },
        { name: `${NAME}'s pack`, stacks: mind.pack.stacks, places: mind.pack.places, sort: (how) => sort(mind.pack, how), give: (i, all) => { const s = mind.pack.stacks[i]; if (!mind.parts(s.id)) return `${NAME} keeps one thing to fight with. Give them another blade first`; const n = hand(mind.pack, pack, i, all); if (!n) return 'Your pack is full'; sounds.scuff(); return `You take: ${told({ id: s.id, n })}`; } },
      ] },
    };
  }, (p) => mateDo(p.does), thumbs);
  menu.fill('mate', matePage);
  /** The Mods menu: things that turn up in front of you, to try them without looking for them first. */
  const inFront_ = (): { label: string; put(): string }[] => {
    const at = (far: number) => { const x = player.x - Math.sin(player.yaw) * far, z = player.z - Math.cos(player.yaw) * far; return { x, z, y: valley.heightAt(x, z) }; }, PARTS_: ItemId[] = ['leg', 'ribs', 'raw', 'rabbit', 'pelt', 'antlers', 'hide', 'bones'];
    return [{ label: 'One of each piece of meat in front of me', put: () => { spill(bags, PARTS_.map((id) => ({ id, n: 1 })), at(1.6)); return 'There they are'; } },
      ...([['A deer', 'deer', 'stands', 14], ['A hurt deer with its trail', 'deer', 'hurt', 5], ['A dead deer', 'deer', 'dead', 3], ['A dead rabbit', 'rabbit', 'dead', 2]] as const).map(([name, kind, as, far]) => ({ label: `${name} in front of me`, put: () => {
        const p = [0, 0.5, -0.5, 1, -1, 1.6, -1.6].map((a) => ({ x: player.x - Math.sin(player.yaw + a) * far, z: player.z - Math.cos(player.yaw + a) * far })).find((q) => herds.open(q.x, q.z)); if (!p) return 'There is no room for it here. Try a more open spot';
        const spilt = herds.bring(kind, p, player, as); if (!spilt) return 'Only whoever started the game can do that'; for (const s of spilt) trail.add({ ...s, h: land.clock.hours }); if (as === 'hurt') tracked_ = performance.now(); return as === 'hurt' ? 'Its trail begins in front of you. Crouch to see where it goes on' : 'There it is';
      } })),
      { label: 'A snare with a rabbit in it in front of me', put: () => { const p = at(1.8); if (!herds.open(p.x, p.z)) return 'There is no room for it here. Try a more open spot'; built!.putThere(thingOf('snare', { ...p, yaw: player.yaw }, '', [], 0, false, false, {}, { trap: [1, 0, 1] })); snaresDrawn.show(placed_); return 'There it is'; } }];
  };
  /** "Try things out" (docs/TRY_OUT.md): only for whoever tests, so nobody else loads any of it. */
  let tryOut: TryOut | null = null;
  if (TESTING) {
    const cheats_ = TEST_KEYS ? $('tools').appendChild(document.createElement('div')) : $('tools'), land_ = (x: number, z: number, yaw: number, name: string) => { fly = null; sat = null; closeFit(); if (ride) friend.out(ride.t.car); quit(); const spot = push(x, z, BODY) ?? { x, z }; player.place(spot.x, spot.z, yaw, 0); look(); camera.getWorldDirection(ahead); meet(); horde.begin(you); sign(name); enter(); };
    const cheats = createTestPage(cheats_, {
      sliders: (Object.keys(RING_ROWS) as (keyof typeof RING)[]).map((k) => { const [least, most, by, label, unit] = RING_ROWS[k]; return { label, least, most, by, unit, now: () => RING[k], set: (v) => { RING[k] = v; remember(RINGS, RING); ringed_ = 0; } }; }),
      stands: [...(['big_bench', 'big_crate'] as const).map((id) => ({ label: `A ${furn(id).name.toLowerCase()} in front of me`, put: () => { const spot = roomFor_(id); if (!spot) return 'There is no room for it here. Try a more open spot'; built!.putThere(thingOf(id, spot)); ringed_ = 0; return 'There it is'; } })), ...inFront_()],
      boxes: [
        { label: 'God mode', about: 'Nothing can hurt you, and you never get hungry, thirsty or tired', on: () => tools.safe, set: (yes) => { tools.safe = yes; return yes ? 'Safe, fed and rested' : 'You can be hurt again'; } },
        { label: 'Fly mode', about: `${keyFor('jump')} up, ${keyFor('crouch')} down, hold ${keyFor('run')} to go fast. Touch the ground to walk again`, on: () => fly !== null, set: (yes) => { if (yes) return takeOff() || 'Go back in the game, and you are in the air'; if (fly) touchDown(valley.heightAt(fly.pos.x, fly.pos.z)); return 'Back on your feet'; } },
        { label: 'The dead leave you alone', about: 'Animals too. They wander about as if you were not there', on: () => tools.unseen, set: (yes) => { tools.unseen = yes; return yes ? 'Nobody notices you' : 'They can see you again'; } },
        { label: 'Building is free', about: 'No hammer, and nothing to build with', on: () => built!.free, set: (yes) => { built!.free = yes; return yes ? 'Build whatever you like' : 'Building takes a hammer and materials again'; } },
        { label: 'Phone never runs down', about: 'It stays at 100 percent, whatever you do with it', on: () => tools.power, set: (yes) => { tools.power = yes; if (yes) charge = 100; return yes ? 'Your phone is full, and it stays full' : 'Your phone runs down again'; } },
        { label: 'Stop the clock', about: 'It stays the hour it is', on: () => tools.still, set: (yes) => { tools.still = yes; return yes ? 'The sun stays where it is' : 'Time goes on'; } },
      ],
      hour: () => land.clock.hour, setHour: (h) => land.setHour(h), dead: () => tools.dead,
      setDead: (n) => { tools.dead = n; if (n) horde.grow(n); meet(); horde.begin(you); },
      give: (s) => pack.add(s), heal: () => { wound.shut(); health = needs.food = needs.water = 100; needs.slept(); },
      kit: () => { for (const [id, n] of [['rounds', 60], ['shells', 24], ['beans', 3], ['water', 3], ['kit', 2], ['hunting', 1], ['hatchet', 1], ['fireaxe', 1], ['propaneTank', 1], ['shotgun', 1], ['pump', 1], ['rifle', 1], ['riflerounds', 24], ['hammer', 1], ['plank', 24], ['nails', 60], ['stones', 20], ['scrap', 20], ['cloth', 10], ['parts', 6]] as const) if (pack.count(id) < n) pack.add({ id, n: n - pack.count(id) }); },
      parts: () => MOD_IDS.filter((id) => goesOn(id).length > 0 && !pack.count(id) && !HELD_IDS.some((w) => Object.values(rack.on[w]).includes(id)) && !pack.add({ id, n: 1 })).length,
      horde: () => { const n = Math.ceil(Math.max(1, nightOf(land.clock.hours)) / 5) * 5; land.clock.hours = (n - 1) * 24 + 20.4; land.setHour(20.45); raid.stood = Math.min(raid.stood, n - 1); raid.on = false; const { food, water } = needs; growing(); Object.assign(needs, { food, water }); }, // the days in between do not starve you
      together: [{ label: 'With a pretend player', go: () => part(location.pathname + toRoom(location.search, 'bot')) }, { label: 'Two windows on this computer', go: () => part(location.pathname + toRoom(location.search, 'test')) }, ...(ROOM ? [{ label: 'Back to playing alone', go: () => part(location.pathname + toRoom(location.search, null)) }] : [])],
      shutUp: () => { const s = within({ x: player.x, y: player.y + 0.5, z: player.z }); if (!s) return 'Go into a house first'; for (const w of waysIn.get(s)!) { if (w.door) { w.door.broken = false; w.door.open = false; } w.boards = FULL; w.hurt = w.old = 0; changed(w); } return 'Every way in is boarded up'; },
      cabin: () => {
        const c = { x: player.x - Math.sin(player.yaw) * 8, z: player.z - Math.cos(player.yaw) * 8 }, list = cabin(c, player.yaw, 0, 2, 2, { wall: [1, 0], roof: 5, floor: 1 }), y = built!.level(list) + CLEAR; for (const p of list) p.y += y;
        const no = list.filter((p) => p.kind === 'foundation').map((p) => against(p, built!.all, { heightAt: valley.heightAt, taken })).find(Boolean); if (no) return `${no}. Try another spot`;
        built!.raise(list); return 'There it is, and it is yours to take apart';
      },
      kitchen: kitchen_,
      building: () => { unlocked_ = !unlocked_; return unlocked_ ? `The build menu opens with ${keyFor('build')} again, until you close the game` : 'The build menu is locked again'; },
      places: () => [...(signs_.numbers && HERE === 'concrete' ? visits_().map((v) => ({ name: v.name, go: () => land_(v.x, v.z, v.yaw, v.name) })) : []), ...KIT.slice(0, 1).map((i) => { const q = PLOTS[i], s = q.sides[q.front], p = along(s, q.door, 9), d = along(s, q.door); return { name: 'The house made of building pieces', go: () => land_(p.x, p.z, Math.atan2(p.x - d.x, p.z - d.z), 'Made of the pieces you build with') }; }), ...STOPS.map((v, i) => ({ name: v.name, go: () => { goTo(i); enter(); } })), ...insides.map((s) => { const d = s.doors[0], p = s.at((d.hole.from + d.hole.to) / 2, -1.6), q = s.at((d.hole.from + d.hole.to) / 2, 1); return { name: `The ${s.plan}${s.plan === 'house' ? ` ${insides.filter((k) => k.plan === 'house').indexOf(s) + 1}` : ''}`, go: () => land_(p.x, p.z, Math.atan2(p.x - q.x, p.z - q.z), 'At the door') }; }),
        ...trucks.map((t, i) => ({ name: `Truck ${i + 1}`, go: () => { const p = onCar(t.car, 2.1, 0); land_(p.x, p.z, Math.atan2(p.x - t.car.x, p.z - t.car.z), 'At the truck'); } })), { name: NAME, go: () => land_(friend.walker.x + 1.6, friend.walker.z, Math.PI / 2, `With ${NAME}`) }],
      truck: () => { if (!ride) { const { by: t } = nearest(), p = onCar(t.car, 1.6, 0); fly = null; closeFit(); down = 0; using.stop(); player.place(p.x, p.z, 0, 0); carry = null; getIn(t); } if (ride) { ride.wiring = null; ride.engine = ride.t.car.wired = true; } enter(); },
      speed: () => { meter.test(); enter(); },
    });
    if (!TEST_KEYS) menu.fill('tools', cheats);
    else void import('./tryout').then(({ createTryOut, halves }) => {
      const mine_ = $('tools').appendChild(document.createElement('div')); tryOut = createTryOut(mine_, { scene, camera, tier, sound: ambience.sound, here: () => ambience.sound.heard, inside: () => ride !== null || !!shelter(player), playing: () => playing(), groundAt: valley.heightAt, town: town.object.children.find((o) => o.name === 'buildings shade') as import('three').Mesh, pieces: () => built!.all, wind: () => land.wind, weather: land.weather,
        cab: () => (ride && !out() ? { x: camera.position.x, z: camera.position.z, yaw: ride.t.car.yaw, wide: TRUCK_SIZE.half * 2, long: 2.4, top: camera.position.y + 0.45 } : null) });
      menu.fill('tools', halves($('tools'), cheats_, mine_, cheats.show, tryOut.show));
    });
  }

  const axis = (plus: Action, minus: Action) => Number(on(plus)) - Number(on(minus));
  /** How far there is room to lean this way, 0 to 1. */
  const room = (way: number) => {
    const out = { x: Math.cos(player.yaw) * way, y: 0, z: -Math.sin(player.yaw) * way }, hit = cast({ x: player.x, y: player.eyeY, z: player.z }, out, LEAN + 0.22, world);
    return hit ? Math.max(0, hit.distance - 0.22) / LEAN : 1;
  };
  const look = () => {
    const aside = feel.side + player.lean * LEAN;
    camera.position.set(player.x + Math.cos(player.yaw) * aside, player.eyeY + feel.up - 0.07 * Math.abs(player.lean), player.z - Math.sin(player.yaw) * aside);
    const deed = using.deed, bent = deed && doing(deed.how).low ? muchAt(deed.k) : 0;
    if (bent_ > 0) { const k = Math.sin(Math.min(1, (1.9 - bent_) / 0.35) * Math.min(1, bent_ / 0.6) * Math.PI / 2); camera.position.y -= 0.42 * k; }
    if (sat) camera.position.set(sat.x, sat.y + SAT_EYE + feel.up * 0.4, sat.z); else camera.position.y -= 0.38 * bent * (1 - player.crouched); // down to them
    if (using.at && deed && !sat) { const t = using.at, p = camera.position, far = Math.hypot(t.x - p.x, t.y - p.y, t.z - p.z), go = (bendTo(far) * bentAt(deed.how, deed.k) * (steady.matches ? 0.4 : 1)) / Math.max(far, 0.01); p.set(p.x + (t.x - p.x) * go, Math.max(player.y + 0.45, p.y + (t.y - p.y) * go), p.z + (t.z - p.z) * go); } // you bend to what you take
    camera.rotation.set(Math.max(-1.55, Math.min(1.55, player.pitch + feel.pitch - 0.12 * bent - (bent_ > 0 ? 0.7 * Math.min(1, (1.9 - bent_) / 0.35) * Math.min(1, bent_ / 0.6) : 0))), player.yaw + feel.yaw, feel.roll, 'YXZ');
    sitting();
    if (mine.doll && down) { // you see it from where your head is
      mine.eyes(lying.at, lying.facing);
      const k = Math.min(1, lain / 0.3); camera.position.lerp(lying.at, k); camera.quaternion.slerp(lying.facing, k);
    } else if (rising !== null && rising < 1.3) { const k = rising / 1.3, back = 1 - k * k * (3 - 2 * k); camera.position.lerp(lying.at, back); camera.quaternion.slerp(lying.facing, back); }
    const wide = phone.lens ? lensAt(phone.zoom) : out() ? wideAt(ride!.drive.speed) : overSights(settings.ways.wide, ZOOM * (arms.id === 'rifle' ? 1.75 : 1), gun.aim()) + feel.wide + (ride ? Math.min(12, Math.max(0, Math.abs(ride.drive.speed) - 8) * 0.4) : 0);
    if (Math.abs(camera.fov - wide) > 0.02) { camera.fov = wide; camera.updateProjectionMatrix(); }
  };
  /** The slow pictures behind the menus. */
  const cut = $('cut'), steady = matchMedia('(prefers-reduced-motion: reduce)'), filming = () => !playing() && !live.on, AT_HOME = (HERE === 'rockport' ? ROCKPORT : HOME).map((p) => stand(p, valley.heightAt));
  let ran = 0, round: Shot | null = null, real: number | null = null;
  const lift = (seconds: number) => { cut.animate([{ opacity: 1 }, { opacity: 0 }], { duration: seconds * 1000, easing: 'ease-out' }); };
  /** Before you come in, the light is the evening's whatever your save says. The clock goes back to yours before anything counts the hours. */
  const evening = () => { real = land.clock.hours; land.clock.hours = Math.floor(real / 24) * 24; land.setHour(EVENING); };
  const begin = () => { if (real === null) return; land.clock.hours = real; land.setHour(land.clock.hour); real = null; };
  const film = (dt: number) => {
    ran += dt;
    if (menu.started && !round) return;
    const f = reel(menu.started ? [round!] : AT_HOME, ran, steady.matches), { yaw, pitch } = aimAt(f.eye, f.look), dark = f.dark.toFixed(2);
    camera.position.set(f.eye.x, f.eye.y, f.eye.z); camera.rotation.set(pitch, yaw, 0, 'YXZ');
    if (camera.fov !== NARROW) { camera.fov = NARROW; camera.updateProjectionMatrix(); }
    if (cut.style.opacity !== dark) cut.style.opacity = dark;
  };
  /** Into the menu, or out of it. */
  const turnOver = (out: boolean) => {
    ran = 0; cut.style.opacity = '0'; lift(out ? 0.9 : 0.35);
    if (!out) return;
    round = above(player, valley.heightAt, PLOTS.map((p) => p.p[0]), LAND.size * 0.4);
  };
  $('hud').querySelector('.town')?.replaceChildren(`${TOWNS[HERE].name}, ${STATE}`);
  toStart();
  if (saved) { putBack(saved.home); look(); meet(); horde.begin(you); sign(`Day ${day()}`); lastSave(saved.hours); }
  if (CAME) {
    putBack(CAME); if (CAME.car !== null) getIn(trucks[CAME.car]); if (!CAME.stay) { sign(TOWNS[HERE].name); if (!KNOWN.has(HERE) && !saved?.seen?.[HERE]) setTimeout(() => say2('You do not know this place. Your map fills in as you go'), 7000); }
    if (ride) { const r = ride as Ride; if (CAME.stay !== 'still') { r.wiring = null; r.engine = true; } r.door = 0; r.t.opened.left = false; easing = 0; if (CAME.mate) friend.board(); } meet(); if (CAME.stay) horde.begin(you); // round where you stand, not where you wake up
  }
  look();
  camera.updateProjectionMatrix();
  await Promise.all([gun.ready, wiresModel.ready]);
  shoot(0);
  // everything the guns can show is drawn once now, so the first shot does not stall
  const hidden: Object3D[] = [];
  gun.object.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
  effects.show(true, camera.getWorldDirection(ahead).multiplyScalar(3).add(camera.position));
  twin.object.visible = true; twin.object.position.set(camera.position.x + ahead.x, camera.position.y - 1.5, camera.position.z + ahead.z);
  wiresModel.warm(true); truckViews[0]?.view.object.add(wiresModel.object); dust.ready(true); dust.object.position.set(0, 0, 0);
  horde.show(true, { x: camera.position.x + ahead.x, y: camera.position.y - 1.5, z: camera.position.z + ahead.z });
  friend.object.visible = true; friend.object.position.copy(twin.object.position);
  animals.ready(true); built.warm(true);  waysDrawn.warm(true, camera); const see = camera.getWorldDirection(new Vector3()), off = (m: number, low: number) => ({ x: camera.position.x + see.x * m, y: camera.position.y + see.y * m - low, z: camera.position.z + see.z * m }); camping.warm(off(3.5, 0.6)); cooking.warm(off(2.6, 0.5)); boxesDrawn.warm(off(3, 0.3)); benchDrawn.warm(off(3, 1.2)); tentsDrawn.warm(off(4, 1.2)); rainDrawn.warm(off(2.5, 1.2)); racksDrawn.warm(off(3, 1.2)); snaresDrawn.warm(off(3, 1)); bagsDrawn.warm(off(2.5, 0.4)); roomsDrawn.fill(camera.position); furniture.warm(off(4.5, 0.6)); camps.warm(off(3, 0.5)); felling.warm(off(3.2, 0.4)); berries.warm(off(3.4, 0.4)); wild.warm(off(3.4, 0.5)); rodView.warm(camera); powerDrawn.warm(off(4, 0.6)); grillsDrawn.warm(off(4.4, 0.8)); garden.warm(off(5, 1));
  const truck_ = truckViews[0]?.view.object, stood = truck_?.position.clone(); if (truck_) { const p = off(7, 1); truck_.position.set(p.x, p.y, p.z); truck_.visible = true; } // or the game stops for a moment when you come up to the first one
  roomLight.fill(camera.position, sunAt());
  if (!ROOM && !CAME && !INTENT?.go) menu.early(saved?.hours ?? null);
  await land.warm(bar.at); await pictures;
  bar.at('last'); await glimpse([{ show: () => phone.show(), hide: () => { phone.hide(); $('phone').hidden = true; } }, { show: () => built!.peek(true), hide: () => built!.peek(false) }]);
  if (truck_) truck_.position.copy(stood!);
  animals.ready(false); built.warm(false); boxesDrawn.warm(null); benchDrawn.warm(null); tentsDrawn.warm(null); rainDrawn.warm(null); racksDrawn.warm(null); snaresDrawn.warm(null); waysDrawn.warm(false, camera); bagsDrawn.warm(null); camping.warm(null); cooking.warm(null); furniture.warm(null); camps.warm(null); felling.warm(null); felling.stumps(stumps); berries.warm(null); wild.warm(null); rodView.warm(null); powerDrawn.warm(null); grillsDrawn.warm(null); garden.warm(null);
  for (const o of hidden) o.visible = false;
  effects.show(false, camera.position); dust.ready(false); wiresModel.warm(false);
  twin.object.visible = false;
  horde.show(false, camera.position);
  let last = performance.now(), leaping = false;
  renderer.setAnimationLoop((now: number) => {
    if (leaving) return;
    const t0 = performance.now(), dt = Math.min(0.1, Math.max(0, now - last) / 1000);
    last = now;
    meter.frame(now); padding(dt, now);
    const most = (a: number, b: number) => (Math.abs(b) > Math.abs(a) ? b : a), wheel = ride !== null && !ride.wiring, still_ = !playing() || fitting !== null || ride?.wiring || ((mateMenu.on || (phone.out && !phone.lens)) && hands.pad);
    let forward = most(axis('forward', 'back'), still_ ? 0 : wheel ? sticks.right - sticks.left : -sticks.move.y), strafe = most(axis('right', 'left'), still_ ? 0 : wheel ? sticks.move.x * (0.55 + 0.45 * Math.abs(sticks.move.x)) : sticks.move.x);
    if (dash && !ride) { const n = Math.hypot(forward, strafe) || 1; forward /= n; strafe /= n; } // a run is a run, however far the stick is pushed
    const fast = on('run') || dash, { ways } = settings;
    if (together) { together.frame(now); towing(dt); }
    if (fly) {
      const n = Math.max(1, Math.hypot(forward, strafe));
      fly.update(dt, { move: { x: strafe / n, y: axis('jump', 'crouch'), z: forward / n }, look: { ...turn }, fast, toggleWalk: false }, valley);
      fly.apply(camera);
      const { x, y, z } = fly.pos, feet = y - EYE, floor = floorAt(x, z, feet), deep = valley.waterDepthAt(x, z) > DEEP && floor <= valley.heightAt(x, z); if (!deep) shore_ = { x, z };
      player.x = x; player.z = z; player.y = feet; player.yaw = fly.yaw; player.pitch = fly.pitch; player.speed = 0; player.running = false; // the map and the world go along with you
      if (lands({ eye: y, rise: fly.vel.y, floor, deep })) { touchDown(feet); look(); }
    } else if (ride) {
      riding(dt, forward, strafe);
      feel.wish(dt, 0, 0); feel.aim(dt, 0, 1, 0, 0, 0, null); feel.update(dt, 0, true, false, player.y);
      swayed = dt; look(); settle(dt);
    } else if (fitting) {
      if (playing() || live.on) fits();
      player.speed = 0; player.running = false; feel.wish(dt, 0, 0); feel.aim(dt, 0, 1, 0, 0, 0, null); feel.update(dt, 0, true, false, player.y);
      look(); settle(dt);
    } else {
      feel.wish(dt, forward, strafe);
      wants.aim = !built!.on && !mover.on && !phone.out && !mateMenu.on && (ways.aim === 'press' ? stays.aim : on('aim'));
      // firing, aiming, or hitting out breaks a run for a moment
      still = wants.fire || early > 0 || wants.aim || arms.bashing !== null || wants.bash ? 0.35 : Math.max(0, still - dt);
      const laden = carry !== null && carry.kind !== 'rabbit', run = fast && forward > 0 && still <= 0 && !down && !needs.winded && !laden && !phone.out;
      if (sat && !asleep && (Math.hypot(forward, strafe) > 0.4 || tapped.has('jump') || tapped.has('crouch') || tapped.has('crawl') || down || built!.on || carry)) { getUp(); for (const a of ['jump', 'crouch', 'crawl'] as const) tapped.delete(a); }
      const jump = stance.update({ crouch: tapped.has('crouch'), crawl: tapped.has('crawl'), jump: tapped.has('jump'), run, crouchHeld: on('crouch') }, ways.crouch === 'hold' && !hands.pad), way = built!.on ? 0 : ways.lean === 'press' ? stays.lean : axis('leanRight', 'leanLeft');
      if (tapped.has('jump')) leaping = jump; else if (!on('jump')) leaping = false; // held on, it catches a ledge in the air
      const climbed = player.climbing, stood = player.grounded;
      player.update(dt, { forward: low_() || sat ? 0 : feel.forward, strafe: low_() || sat ? 0 : feel.strafe, run: run && !sat, crouch: stance.mode === 'crouch' || down > 0, crawl: stance.mode === 'crawl', jump: leaping && !down && !laden, lean: down || !way ? 0 : way * Math.min(1, room(way)), slow: laden || phone.out ? 1 : gun.aim() });
      if (climbed === null && player.climbing !== null) { sounds.scuff(); needs.spend(LEAP); } else if (stood && !player.grounded && leaping) needs.spend(LEAP);
      if (playing() || live.on) needs.breathe(dt, player.running, ride ? 'car' : sat ? (warmBy() ? 'fire' : 'chair') : null);
      feel.aim(dt, gun.aim(), swaying(isGun(arms.id) ? rack.gun(arms.id).sway : 1, 0.5 * player.crouched + 0.4 * player.prone), player.speed, player.lean, feel.strafe, player.climbing);
      feel.update(dt, player.speed, player.grounded, player.running, player.y);
      look(); settle(dt);
    }
    turn.yaw = turn.pitch = 0;
    tapped.clear();
    if (live.on) begin();
    phoning(dt); shoot(dt);
    land.shapes(filming() ? SHAPES : 0); if (filming()) { film(dt); route.update(player, 300); } // the ways round you are known when you come in
    bodies(dt);
    neighbors(dt);
    if (playing() || live.on) roadOut();
    if (leaving) return;
    if (playing() || live.on) toppling(dt); fishing(dt); berries.update(player); wild.update(player); grillsDrawn.update(player); if (playing() || live.on) { baiting(dt); ailing(dt); } looting(dt); campingOut(dt); shine(dt); if (playing() || live.on) dust.update(dt);
    if (gone_) driveOff(dt); town.update(camera); doorsDrawn.update(dt); waysDrawn.update(camera, playing() || live.on ? dt : 0); scrawls.keep((k) => { const w = wayAt.get(k); return !w || (w.glass && !w.boards); });
    boxesDrawn.update(dt); camps.update(camera, playing() || live.on ? dt : 0); bagsDrawn.near(camera.position); if ((rest_ += dt) > 1) { rest_ = 0; if (downTo(15)) bagsDrawn.show(bags); } roomsDrawn.update(camera.position); furniture.update(camera, playing() || live.on ? dt : 0); larder.update(camera.position, dt);
    truckViews.forEach((v, i) => v.view.update(playing() || live.on ? dt : 0, trucks[i].opened, camera));
    land.clock.paused = tools.still || (!playing() && !live.on); // the menu is up: the day waits too
    if (real === null) growing(dozing !== null);
    readings(dt);
    animals.update(playing() || live.on ? dt : 0, camera); trailDrawn.update(dt, camera);
    garden.update(camera); roomLight.update(dt, camera.position, sunAt());
    land.update(dt);
    ambience.update(dt); tryOut?.update(dt, dt);
    if (canvas.width === 0) return;
    if (!filming() || !chart.draw(dt)) land.render();
    if (snapping) develop(); if (DISK && menu.started && !down && !asleep && performance.now() > snapAt) portrait();
    tuner.frame(dt, playing() && !ride && !fitting && !fly && !down && !asleep && player.speed > 0.8 && !insideAt(player.x, player.z)); pace.frame(dt, t0);
  });
  evening(); lift(1.6);
  if (arrivalRoad) { await arrivalRoad.finish(); history.replaceState(history.state, '', location.pathname + location.search); }
  cover.classList.add('ready');
  bar.done(); awaited.stands = true;
  menu.ready(saved?.hours ?? null, CAME !== undefined && !CAME.stay);
  if (awaited.go) { const { go } = awaited; awaited.go = null; if (document.hasFocus()) go(); else window.addEventListener('focus', () => { if (!menu.started) go(); }, { once: true }); } // nobody is put into the game while they are in another window
  if (together) say.textContent = roomLine();
  if (import.meta.env.DEV) Object.assign(window, { ud: { dropping, layDown, tooNear, startled, lieDown, getUp, abed: () => [abed_, asleep, dozing], mover, useOne, doKey: (a: Action, code = '') => does(a, code), hold: (code: string, on_: boolean) => { if (on_) keys.add(code); else keys.delete(code); }, tryOut: () => tryOut, kitchen: kitchen_, marks: marks_, markOut, prepDrawn, together, bot: () => bot, theirAt: apart, theirBody: () => twin, joinIn: () => joinIn(), edge: { asking: () => asking_?.to ?? null, answer }, seen: seen_, chart: () => chart, pois, found: found_, wild, books: books_, readBook, baits, layBait, spoiling, topple, takeDown, lying_: downed_, regrowing, cast_: (l: Line | null) => { line = l; cast_ = 9; }, heart: inside_, memory, rack, refit, benchHere, props: props_, undo, pluck, forage, wildNear, apartAt, phone, album, notes, setCharge: (n: number) => { charge = n; }, charge: () => charge, power, larder, fridges_: roomOf_, lookedAt: looked, nameOf_: called, insides_: () => rooms, modelFor, plumbing, gassing, setPower, rodView, did, done: done_, felling, fallen: downed_, stumps, hew, berries, line: () => line, castOut, pullIn, atWater, inWater, dishes, recipes: recipes_, needs_: needs, openCook, hordes: () => hordes, storeys, kitHomes, furniture, boxes, boxesDrawn, menu, built, building, builds, does, serve, double, camps, unlid, look4: search, torch, flash, fires, camping, makeFire, makeCans, makeRoll, bedroll, homes, mine_, bags, raidOf: () => raid, level: () => level, playAs, ways, waysIn, waysDrawn, raid, banged, changed, within, danger, tools, atWay, doors, swingDoor, tuner, pace, film: AT_HOME, openFit, closeFit, fitting: () => fitting, getIn, getBeside, towed: () => towed, aboard, getOut, ride: () => ride, outside, swapView, dust, wary, friend, route, trucks, truckViews, nearest, swing, restand, handy, shoulder, setDown, laid, showLaid, camera, rolls, picked, looked, emptied, shelves_, save, soft, CLUTTER, CAMPS, yards, herds, needs, chore, hurt: (n: number) => struck(n, 'Test'), land, live, horde, twin, newTwin: () => { const f = heroes[who](groundFor(() => player), gun.guns); scene.add(f.object); return f; }, mine, pack, search, using, gun, vitals: () => ({ health, down }), arms, wants, stance, feel, tops, settings, press, insides, town, player, goTo, keys, fly: () => fly, takeOff, view: (x: number, y: number, z: number, yaw: number, pitch: number) => { fly = new FreeFly({ x, y, z }, yaw, pitch); }, stand: () => { fly = null; } } }); // for looking around from the browser console
  const rest = leftovers = land.compileRest().then(() => chart.ready()); await rest; if (leftovers === rest) leftovers = null;
}

function fail(e: Error) {
  console.error(e);
  arrivalRoad?.stop();
  cover.classList.remove('gone', 'ready');
  walk.hidden = $('bar').hidden = true;
  say.textContent = e.message;
}
main().catch(fail);
