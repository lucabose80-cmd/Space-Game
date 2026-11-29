export type Facing = 'down' | 'up' | 'left' | 'right';
export type Rect = { x: number; y: number; w: number; h: number };
export const WORLD = { width: 1920, height: 1080 };
export const FLOOR = { left: 88, right: 1832, top: 324, bottom: 992 };
export const COLLIDERS: Rect[] = [
  { x: 112, y: 292, w: 444, h: 164 }, // checkout feet and front
  { x: 112, y: 476, w: 280, h: 224 }, // left stock crates
  { x: 1450, y: 256, w: 332, h: 188 }, // right shelving
  { x: 1712, y: 476, w: 116, h: 308 }, // right stock
  { x: 112, y: 824, w: 180, h: 120 }, // salvage bench
  { x: 1372, y: 864, w: 124, h: 112 }, // patched crate
];
export const CONSOLE = { x: 490, y: 480, radius: 105 };
export const PLAYER_RADIUS = 17;
export const MAX_SPEED = 245;
export type LabPlayer = {
  x: number; y: number; vx: number; vy: number;
  facing: Facing; gait: number; elapsed: number; moving: number;
  interaction: number; repaired: boolean;
};
export function makePlayer(): LabPlayer {
  return {
    x: 960, y: 780, vx: 0, vy: 0, facing: 'down',
    gait: 0, elapsed: 0, moving: 0, interaction: 0, repaired: false,
  };
}
export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
export function circleTouchesRect(x: number, y: number, r: number, rect: Rect): boolean {
  return (x - clamp(x, rect.x, rect.x + rect.w)) ** 2 +
    (y - clamp(y, rect.y, rect.y + rect.h)) ** 2 < r * r;
}
export function nearConsole(player: Pick<LabPlayer, 'x' | 'y'>): boolean {
  return Math.hypot(player.x - CONSOLE.x, player.y - CONSOLE.y) <= CONSOLE.radius;
}
export function interact(player: LabPlayer): boolean {
  if (!nearConsole(player)) return false;
  player.facing = 'up';
  player.interaction = 0.65;
  player.vx = player.vy = 0;
  return true;
}
/** Foot-centred movement. All time values in seconds, independent of refresh rate. */
export function stepPlayer(player: LabPlayer, inputX: number, inputY: number, delta: number): void {
  const dt = clamp(delta, 0, 0.05);
  player.elapsed += dt;
  if (player.interaction > 0) {
    player.interaction = Math.max(0, player.interaction - dt);
    player.vx = player.vy = 0;
    if (player.interaction === 0) player.repaired = true;
    return;
  }
  const magnitude = Math.hypot(inputX, inputY);
  const nx = magnitude > 1 ? inputX / magnitude : inputX;
  const ny = magnitude > 1 ? inputY / magnitude : inputY;
  const blend = 1 - Math.exp(-(magnitude ? 22 : 30) * dt);
  player.vx += (nx * MAX_SPEED - player.vx) * blend;
  player.vy += (ny * MAX_SPEED - player.vy) * blend;
  if (!magnitude && Math.hypot(player.vx, player.vy) < 1) player.vx = player.vy = 0;
  const oldX = player.x, oldY = player.y;
  const x = clamp(oldX + player.vx * dt, FLOOR.left + PLAYER_RADIUS, FLOOR.right - PLAYER_RADIUS);
  const y = clamp(oldY + player.vy * dt, FLOOR.top + PLAYER_RADIUS, FLOOR.bottom - PLAYER_RADIUS);
  if (!COLLIDERS.some((rect) => circleTouchesRect(x, oldY, PLAYER_RADIUS, rect))) player.x = x;
  else player.vx = 0;
  if (!COLLIDERS.some((rect) => circleTouchesRect(player.x, y, PLAYER_RADIUS, rect))) player.y = y;
  else player.vy = 0;
  const distance = Math.hypot(player.x - oldX, player.y - oldY);
  player.gait += distance * (Math.PI * 2 / 125);
  player.moving += ((distance > 0.08 ? 1 : 0) - player.moving) * (1 - Math.exp(-24 * dt));
  // Face input immediately, including when a counter stops forward movement.
  if (magnitude) {
    player.facing = Math.abs(nx) > Math.abs(ny)
      ? (nx < 0 ? 'left' : 'right') : (ny < 0 ? 'up' : 'down');
  }
}
