// Pure, DOM-free animation/movement helpers for the ?newgame probe. Node-testable.

export const GRID = 3;

/** @returns {number} value rounded to the 3px logical grid */
export function snapToGrid(v, grid = GRID) {
  return Math.round(v / grid) * grid;
}

/** Normalised input vector from held direction set/array. */
export function inputVector(held) {
  const has = (d) => (Array.isArray(held) ? held.includes(d) : held.has(d));
  const dx = (has('right') ? 1 : 0) - (has('left') ? 1 : 0);
  const dy = (has('down') ? 1 : 0) - (has('up') ? 1 : 0);
  if (!dx && !dy) return { dx: 0, dy: 0, moving: false };
  const len = Math.hypot(dx, dy);
  return { dx: dx / len, dy: dy / len, moving: true };
}

/** Facing from raw input; diagonals keep current facing if it is a component, else horizontal. */
export function facingFor(dx, dy, facing) {
  if (!dx && !dy) return facing;
  const h = dx < 0 ? 'left' : 'right';
  const v = dy < 0 ? 'up' : 'down';
  if (!dx) return v;
  if (!dy) return h;
  return facing === h || facing === v ? facing : h;
}

export const ROLL_VECTORS = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };

/**
 * Advance a sprite clock. Never invents frames: only integer indices in [0, frames).
 * @param {{frame:number, clock:number}} s
 * @param {{frames:number, fps:number, loop:boolean}} clip
 * @param {number} dt seconds (already capped)
 * @param {{speed?:number, repeat?:boolean}} [opts] repeat forces looping (manual test repeat)
 * @returns {{frame:number, clock:number, finished:boolean}}
 */
export function advanceFrame(s, clip, dt, opts = {}) {
  const speed = opts.speed ?? 1;
  const loops = clip.loop || !!opts.repeat;
  let frame = s.frame;
  let clock = s.clock + Math.max(0, dt) * speed;
  const per = 1 / clip.fps;
  while (clock >= per) {
    clock -= per;
    if (frame + 1 < clip.frames) frame += 1;
    else if (loops) frame = 0;
    else return { frame, clock: 0, finished: true };
  }
  return { frame, clock, finished: false };
}

/** Manual step (prev/next), wraps; resets the clock so the pose holds. */
export function stepFrame(frame, delta, frames) {
  return { frame: (((frame + delta) % frames) + frames) % frames, clock: 0 };
}

/** Capped frame delta in seconds from RAF timestamps (ms). */
export function cappedDt(nowMs, lastMs, maxDt = 1 / 20) {
  return Math.min(maxDt, Math.max(0, (nowMs - lastMs) / 1000));
}

function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function isWalkable(x, y, floor, obstacles) {
  return inside(floor, x, y) && !obstacles.some((o) => inside(o, x, y));
}

/** Axis-separated move of the foot point so it slides along edges. */
export function resolveMove(x, y, dx, dy, floor, obstacles) {
  let nx = x;
  let ny = y;
  if (isWalkable(x + dx, y, floor, obstacles)) nx = x + dx;
  if (isWalkable(nx, y + dy, floor, obstacles)) ny = y + dy;
  return { x: nx, y: ny };
}
