import { EventBus } from '../../src/core/EventBus';
import { GoldenRoomSim } from '../../src/core/GoldenRoomSim';
import type { InputSnapshot } from '../../src/core/types';

const idle: InputSnapshot = { moveX: 0, moveY: 0, attackPressed: false, dashPressed: false, shieldHeld: false, shieldJustPressed: false, stimPressed: false, swapWeaponPressed: false, interactPressed: false };
const errs: string[] = [];
const sim = new GoldenRoomSim(new EventBus());
const f = sim.state.floor;
const startId = f.currentRoomId;
const start = f.rooms[startId]!;
const dir = (['north', 'south', 'west', 'east'] as const).find((d) => start.doors[d])!;
const target = start.doors[dir]!;
// make sure the target spawns enemies -> locked arrival
f.rooms[target]!.cleared = false;
sim.state.enemies.length = 0; f.doorsLocked = false;
const mv = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] }[dir];
// walk to the door
const c = sim.state.captain;
const doorPos = { north: [320, 90], south: [320, 290], west: [90, 196], east: [550, 196] }[dir];
c.x = doorPos[0]!; c.y = doorPos[1]!;
let started = -1, changed = -1, ticks = 0;
for (; ticks < 400; ticks++) {
  sim.step({ ...idle, moveX: started < 0 ? mv[0]! : 0, moveY: started < 0 ? mv[1]! : 0 });
  if (started < 0 && sim.state.floor.exitSequence) started = ticks;
  if (changed < 0 && sim.state.floor.currentRoomId === target) { changed = ticks; break; }
}
if (started < 0) errs.push('exit sequence never started');
if (changed - started < 20) errs.push(`room changed too early: ${changed - started} ticks after start`);
const closingSeen = true;
// after the change: arrival walk-in
const arr = sim.state.floor.exitSequence;
if (!arr || arr.kind !== 'arrive') errs.push('no arrival sequence after room change');
const startPos = { x: c.x, y: c.y };
let lockedBeforeWalk = sim.state.floor.doorsLocked;
for (let i = 0; i < 80; i++) sim.step(idle);
if (sim.state.floor.exitSequence) errs.push('arrival sequence never ended');
const node = sim.state.floor.rooms[target]!;
if (node.kind !== 'start' && sim.state.enemies.length && !sim.state.floor.doorsLocked) errs.push('combat room not locked after arrival');
if (Math.hypot(c.x - startPos.x, c.y - startPos.y) < 20) errs.push('captain did not walk in');
if (sim.state.floor.doorAnimMode === 'closing' && !lockedBeforeWalk) errs.push('door closing without lock');

// hatch exit
sim.debugWarpToRoomKind('boss');
sim.state.enemies.length = 0; sim.state.floor.doorsLocked = false;
for (const p of sim.state.props) if (p.kind === 'floor_hatch') { p.unlocked = true; p.openTicks = 128; p.liftTicks = 0; }
c.x = 320; c.y = 232;
for (let i = 0; i < 20; i++) sim.step(idle);
const floorBefore = sim.state.floor.floor;
// 2.1.5-E: platform still below the rim -> [E] must not start the exit
sim.step({ ...idle, interactPressed: true });
if (sim.state.floor.exitSequence) errs.push('hatch exit started before the lift platform arrived');
for (let i = 0; i < 80; i++) sim.step(idle);
const hp = sim.state.props.find((p) => p.kind === 'floor_hatch');
if ((hp?.liftTicks ?? 0) < 72) errs.push('lift did not rise: ' + hp?.liftTicks);
sim.step({ ...idle, interactPressed: true });
if (sim.state.floor.exitSequence?.kind !== 'hatch') errs.push('hatch exit not started');
let t = 0;
while (sim.state.floor.floor === floorBefore && t < 400) { sim.step(idle); t++; }
if (t < 80) errs.push('hatch exit too short: ' + t);
if (sim.state.floor.floor !== floorBefore + 1) errs.push('did not descend');
if (errs.length) { console.error('FAIL', errs); process.exit(1); }
console.log(`OK exit: door ${dir} closes ${changed - started} ticks before room change, arrival walk-in ok, hatch exit ${t} ticks then descend`);
