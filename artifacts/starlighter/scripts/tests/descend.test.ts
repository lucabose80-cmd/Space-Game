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
// 2.1.11: floor >= 2: lift crash is only hinted (black + rumble), then the captain walks out of a real door of the normal start deck
if (node.templateId !== 'open_bay') errs.push('template ' + node.templateId);
if (s.props.length !== 0) errs.push('props leaked: ' + s.props.map((p) => p.kind));
if (s.floor.exitSequence?.kind !== 'lift_arrive' || s.floor.exitSequence.phase !== 'rise') errs.push('no lift arrival: ' + JSON.stringify(s.floor.exitSequence));
const idle = { moveX: 0, moveY: 0, attackPressed: false, dashPressed: false, shieldHeld: false, shieldJustPressed: false, stimPressed: false, swapWeaponPressed: false, interactPressed: false };
let t = 0;
let sawArrive = false;
while (s.floor.exitSequence && t < 600) { sim.step(idle as never); if (s.floor.exitSequence?.kind === 'arrive') sawArrive = true; t++; }
if (s.floor.exitSequence) errs.push('arrival never ended');
if (!sawArrive) errs.push('no door walk-in after the lift hint');
if (s.floor.currentRoomId !== node.id) errs.push('room changed during arrival');
const cap = s.captain;
if (cap.x < 80 || cap.x > 560 || cap.y < 90 || cap.y > 300) errs.push('captain not inside the room: ' + Math.round(cap.x) + ',' + Math.round(cap.y));
if (cap.fallTicks > 0) errs.push('captain falling after arrival');
if (errs.length) { console.error('FAIL', errs); process.exit(1); }
console.log(`OK descend: start deck, lift hint + door walk-in ${t} ticks, captain at ${Math.round(cap.x)},${Math.round(cap.y)}`);
