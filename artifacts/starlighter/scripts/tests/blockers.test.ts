import { EventBus } from '../../src/core/EventBus';
import { GoldenRoomSim } from '../../src/core/GoldenRoomSim';
import type { InputSnapshot } from '../../src/core/types';

const idle: InputSnapshot = { moveX: 0, moveY: 0, attackPressed: false, dashPressed: false, shieldHeld: false, shieldJustPressed: false, stimPressed: false, swapWeaponPressed: false, interactPressed: false };
function walk(sim: GoldenRoomSim, x: number, y: number, mx: number, my: number, ticks: number) {
  sim.state.captain.x = x; sim.state.captain.y = y;
  for (let i = 0; i < ticks; i++) sim.step({ ...idle, moveX: mx, moveY: my });
  return { x: sim.state.captain.x, y: sim.state.captain.y };
}
const errs: string[] = [];
const sim = new GoldenRoomSim(new EventBus());

sim.debugWarpToRoomKind('camp');
for (let i = 0; i < 40; i++) sim.step(idle);
// generator foot rect x 280-324, y 204-238: walk from the right (x=380,y=222) leftwards -> must stop at x >= 324
let r = walk(sim, 380, 222, -1, 0, 120);
if (r.x < 324) errs.push(`camp: walked into generator, x=${r.x}`);
// free lane below the generator (y=260) must stay passable
r = walk(sim, 380, 262, -1, 0, 120);
if (r.x > 250) errs.push(`camp: free lane blocked, x=${r.x}`);
// corner lamp NW: foot rect x 68-90, y 84-102 -> walking up at x=80 from y=150 must stop at y >= 102
r = walk(sim, 80, 150, 0, -1, 120);
if (r.y < 102) errs.push(`camp: walked into corner lamp, y=${r.y}`);

sim.debugWarpToRoomKind('heal');
for (let i = 0; i < 40; i++) sim.step(idle);
r = walk(sim, 320, 262, 0, -1, 120);
if (r.y < 236) errs.push(`heal: walked into capsule, y=${r.y}`);
// chamber still usable: captain at start position (320,258) is within interact range
sim.state.captain.x = 320; sim.state.captain.y = 258; sim.step(idle);
if (!sim.state.interactPrompt) errs.push('heal: no [E] prompt at start position');

if (errs.length) { console.error('FAIL', errs); process.exit(1); }
console.log('OK blockers: camp generator/lamps + heal capsule block, lanes free, prompts intact');
