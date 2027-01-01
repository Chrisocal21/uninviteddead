/**
 * Beside which spots of the roads the ground is too steep for a parked car. The cars get their places before the land is there, so nobody could ask it how steep it is:
 * a white van stood on its side in a bank of earth, with a trench of gravel round it. `tests/town.test.ts` looks at every car on the real land, and says what belongs in here when the roads or the land change.
 */
export const spotName = (p: { x: number; z: number }) => `${Math.round(p.x)},${Math.round(p.z)}`;
/** More than this across it or along it (rise over run) is too much. */
export const LEANS = { across: 0.17, along: 0.3 };
export const STEEP: ReadonlySet<string> = new Set<string>(['724,499', '48,368', '49,609', '44,622', '-268,9', '-92,102', '58,100', '362,115', '381,110', '394,116', '724,376', '748,395', '773,412', '596,401', '-37,487', '619,355', '717,388', '-1317,204', '-930,801', '464,-257', '437,-237', '-80,56', '84,39', '236,10', '-110,-97', '-148,-121', '-197,-156', '38,605', '33,619', '367,104', '755,385', '584,399', '-37,475', '450,-230', '-155,-111', '710,397']);
