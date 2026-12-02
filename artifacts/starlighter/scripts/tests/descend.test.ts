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
// 2.1.10: floor >= 2 starts in the lift lock corridor (lift west, door east into the start deck), no boss-room state leaked
if (!node.landing) errs.push('arrival room of floor 2 is not the lift corridor');
if (node.templateId !== 'arrival_corridor') errs.push('template ' + node.templateId);
if (node.doors.east === null || s.floor.rooms[node.doors.east]?.doors.west !== node.id) errs.push('corridor east door does not link to the start deck');
if (s.props.length !== 0) errs.push('props leaked: ' + s.props.map((p) => p.kind));
if (s.crates.length !== 0) errs.push('crates=' + s.crates.length);
if (s.debris.length !== 0) errs.push('debris=' + s.debris.map((d) => d.kind));
if (s.floor.exitSequence?.kind !== 'lift_arrive' || s.floor.exitSequence.phase !== 'rise') errs.push('no lift arrival: ' + JSON.stringify(s.floor.exitSequence));
const idle = { moveX: 0, moveY: 0, attackPressed: false, dashPressed: false, shieldHeld: false, shieldJustPressed: false, stimPressed: false, swapWeaponPressed: false, interactPressed: false };
let t = 0;
while (s.floor.exitSequence && t < 400) { sim.step(idle as never); t++; }
if (s.floor.exitSequence) errs.push('arrival never ended');
if (s.captain.x < 200 || s.captain.x > 280) errs.push('captain not in the corridor after arrival: ' + s.captain.x);
// walk to the east door and into the start deck
let w = 0;
while (s.floor.currentRoomId === node.id && w < 600) { sim.step({ ...idle, moveX: 1 } as never); w++; }
if (s.floor.currentRoomId !== node.doors.east) errs.push('could not walk through the east door (room ' + s.floor.currentRoomId + ', x=' + Math.round(s.captain.x) + ',y=' + Math.round(s.captain.y) + ')');
if (errs.length) { console.error('FAIL', errs); process.exit(1); }
console.log(`OK descend: lift corridor, arrival ${t} ticks, walked through the east door in ${w} ticks`);
