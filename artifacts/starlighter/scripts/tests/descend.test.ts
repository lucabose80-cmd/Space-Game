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
if (s.props.length !== 0) errs.push('props leaked: ' + s.props.map((p) => p.kind));
if (s.crates.length !== 1) errs.push('crates=' + s.crates.length);
if (s.debris.map((d) => d.kind).sort().join() !== 'barrel,rubble_s') errs.push('debris=' + s.debris.map((d) => d.kind));
if (errs.length) { console.error('FAIL', errs); process.exit(1); }
console.log('OK descend: start room clean');
