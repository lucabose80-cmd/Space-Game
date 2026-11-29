import type { AstronautPose } from './spaceStationArt/renderer-contract';
import type { LabPlayer } from './restartMotion';

type Point = { x: number; y: number };
const rotate = (p: Point, r: number): Point => ({
  x: p.x * Math.cos(r) - p.y * Math.sin(r),
  y: p.x * Math.sin(r) + p.y * Math.cos(r),
});
const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });
/** Two-bone leg: the boot endpoint remains at the intended contact point. */
function leg(hip: Point, target: Point, bend: number) {
  const thighLength = 140 * 0.16, shinLength = 160 * 0.155;
  const dx = target.x - hip.x, dy = target.y - hip.y;
  const length = Math.hypot(dx, dy) || 1;
  const reach = Math.min(length, thighLength + shinLength - 0.05);
  const ux = dx / length, uy = dy / length;
  const along = (thighLength ** 2 - shinLength ** 2 + reach ** 2) / (2 * reach);
  const across = Math.sqrt(Math.max(0, thighLength ** 2 - along ** 2)) * bend;
  const knee = { x: hip.x + ux * along + uy * across, y: hip.y + uy * along - ux * across };
  const foot = { x: hip.x + ux * reach, y: hip.y + uy * reach };
  return {
    thigh: { ...hip, scale: 0.16, rotation: Math.atan2(-(knee.x - hip.x), knee.y - hip.y) },
    boot: { ...knee, scale: 0.155, rotation: Math.atan2(-(foot.x - knee.x), foot.y - knee.y) },
  };
}
export function astronautPose(player: LabPlayer): AstronautPose {
  const walk = player.moving;
  const side = player.facing === 'left' || player.facing === 'right';
  const sign = player.facing === 'left' ? -1 : 1;
  const stride = Math.sin(player.gait);
  const bob = -Math.abs(Math.cos(player.gait)) * 1.5 * walk +
    Math.sin(player.elapsed * 2.5) * 0.6 * (1 - walk);
  const bodyAngle = side ? Math.min(0.06, Math.abs(player.vx) / 5000) * sign : stride * 0.014 * walk;
  const hip = { x: player.x, y: player.y - 44.5 + bob };
  const shoulder = (x: number) => add(hip, rotate({ x, y: -160 * 0.27 }, bodyAngle));
  // Sink the helmet collar into the shoulder seal, rather than aligning the
  // transparent canvas edge to the top of the torso.
  const head = add(hip, rotate({ x: 0, y: -158 * 0.27 }, bodyAngle));
  const reach = player.interaction > 0 ? Math.sin((1 - player.interaction / 0.65) * Math.PI) : 0;
  const arm = (which: number) => {
    const root = shoulder(which * (side ? 4 : 16));
    const angle = (which * 0.09) + Math.sin(player.gait + (which > 0 ? Math.PI : 0)) *
      (side ? 0.55 : 0.13) * walk - reach * 1.5;
    // Child pivot is transformed by the same parent rotation, never translated independently.
    const elbow = add(root, rotate({ x: 0, y: 144 * 0.135 }, angle));
    return {
      upper: { ...root, rotation: angle, scale: 0.135 },
      lower: { ...elbow, rotation: angle - 0.12 - reach * 0.5, scale: 0.13 },
    };
  };
  const a = arm(-1), b = arm(1);
  const makeLeg = (which: number) => {
    const phase = player.gait + (which > 0 ? Math.PI : 0);
    const hipPoint = { x: hip.x + which * (side ? 4 : 8), y: hip.y };
    const target = {
      x: hipPoint.x + (side ? Math.sin(phase) * 13 * walk * sign : Math.sin(phase) * 2 * walk),
      y: player.y - Math.max(0, Math.cos(phase)) * 5 * walk,
    };
    return leg(hipPoint, target, side ? sign : which);
  };
  const l = makeLeg(-1), r = makeLeg(1);
  return {
    backpack: { x: hip.x, y: hip.y - 25, rotation: bodyAngle, scale: 0.27 },
    torso: { ...hip, rotation: bodyAngle, scale: 0.27 },
    helmet: { ...head, rotation: bodyAngle * 0.4, scale: 0.29 },
    upperArm: [a.upper, b.upper], forearm: [a.lower, b.lower],
    thigh: [l.thigh, r.thigh], boot: [l.boot, r.boot],
  };
}
