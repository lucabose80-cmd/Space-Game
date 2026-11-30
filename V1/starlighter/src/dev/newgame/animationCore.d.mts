export type Dir = 'up' | 'down' | 'left' | 'right';
export interface RectLike { x: number; y: number; w: number; h: number }
export const GRID: number;
export const ROLL_VECTORS: Record<Dir, [number, number]>;
export function snapToGrid(v: number, grid?: number): number;
export function inputVector(held: ReadonlySet<Dir> | readonly Dir[]): { dx: number; dy: number; moving: boolean };
export function facingFor(dx: number, dy: number, facing: Dir): Dir;
export function advanceFrame(
  s: { frame: number; clock: number },
  clip: { frames: number; fps: number; loop: boolean },
  dt: number,
  opts?: { speed?: number; repeat?: boolean },
): { frame: number; clock: number; finished: boolean };
export function stepFrame(frame: number, delta: number, frames: number): { frame: number; clock: number };
export function cappedDt(nowMs: number, lastMs: number, maxDt?: number): number;
export function isWalkable(x: number, y: number, floor: RectLike, obstacles: readonly RectLike[]): boolean;
export function resolveMove(x: number, y: number, dx: number, dy: number, floor: RectLike, obstacles: readonly RectLike[]): { x: number; y: number };
