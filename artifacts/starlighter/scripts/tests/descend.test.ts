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
// 2.1.9: floor >= 2 starts on the landing pad island (unique arrival room), no boss-room state leaked
if (!node.landing) errs.push('start room of floor 2 is not a landing pad room');
if (node.templateId !== 'landing_pad') errs.push('template ' + node.templateId);
if (s.props.length !== 0) errs.push('props leaked: ' + s.props.map((p) => p.kind));
if (s.crates.length !== 0) errs.push('crates=' + s.crates.length);
if (s.debris.length !== 0) errs.push('debris=' + s.debris.map((d) => d.kind));
if (s.floor.exitSequence?.kind !== 'beam_arrive' || s.floor.exitSequence.phase !== 'rise') errs.push('no beam arrival: ' + JSON.stringify(s.floor.exitSequence));
const idle = { moveX: 0, moveY: 0, attackPressed: false, dashPressed: false, shieldHeld: false, shieldJustPressed: false, stimPressed: false, swapWeaponPressed: false, interactPressed: false };
let t = 0;
while (s.floor.exitSequence && t < 400) { sim.step(idle as never); t++; }
if (s.floor.exitSequence) errs.push('arrival never ended');
if (s.room.pits.some((p) => s.captain.x > p.x && s.captain.x < p.x + p.w && s.captain.y > p.y && s.captain.y < p.y + p.h)) errs.push('captain spawned over the abyss');
if (s.captain.fallTicks > 0) errs.push('captain falling after arrival');
if (errs.length) { console.error('FAIL', errs); process.exit(1); }
console.log(`OK descend: landing pad room, beam arrival ${t} ticks, captain on island`);
