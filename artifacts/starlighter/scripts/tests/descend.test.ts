import { EventBus } from '../../src/core/EventBus';
import { GoldenRoomSim } from '../../src/core/GoldenRoomSim';

const sim = new GoldenRoomSim(new EventBus());
sim.debugWarpToRoomKind('boss');
if (!sim.state.props.some((p) => p.kind === 'floor_hatch')) throw new Error('no hatch in boss room');
sim.descendToNextFloor();
const s = sim.state;
const node = s.floor.rooms[s.floor.currentRoomId]!;
const errs: string[] = [];
if (s.floor.floor !== 2) errs.push('floor != 2');
if (node.kind !== 'start') errs.push('not start room: ' + node.kind);
// 2.1.7: floor >= 2 starts on the lift landing deck: only its own (used) arrival hatch, no boss-room state leaked
if (!node.landing) errs.push('start room of floor 2 is not a landing deck');
if (s.props.length !== 1 || s.props[0]!.kind !== 'floor_hatch' || !s.props[0]!.used || s.props[0]!.id !== `hatch_${node.id}`)
  errs.push('props: ' + JSON.stringify(s.props));
if (s.crates.length !== 1) errs.push('crates=' + s.crates.length);
if (s.debris.length !== 0) errs.push('debris=' + s.debris.map((d) => d.kind));
if (s.floor.exitSequence?.kind !== 'lift_arrive' || s.floor.exitSequence.phase !== 'rise') errs.push('no lift arrival: ' + JSON.stringify(s.floor.exitSequence));
// run the arrival: rise -> step off -> hatch closes for good (no interaction afterwards)
const idle = { moveX: 0, moveY: 0, attackPressed: false, dashPressed: false, shieldHeld: false, shieldJustPressed: false, stimPressed: false, swapWeaponPressed: false, interactPressed: false };
let t = 0;
while (s.floor.exitSequence && t < 400) { sim.step(idle as never); t++; }
if (s.floor.exitSequence) errs.push('arrival never ended');
if (Math.round(s.captain.y) !== 266) errs.push('captain not stepped off: ' + s.captain.y);
for (let i = 0; i < 120; i++) sim.step(idle as never);
if (s.props[0]!.unlocked || (s.props[0]!.openTicks ?? 1) !== 0) errs.push('landing hatch not closed: ' + JSON.stringify(s.props[0]));
sim.step({ ...idle, interactPressed: true } as never);
if (s.floor.exitSequence) errs.push('closed landing hatch still interactive');
if (errs.length) { console.error('FAIL', errs); process.exit(1); }
console.log(`OK descend: landing deck clean, lift arrival ${t} ticks, hatch closed`);
