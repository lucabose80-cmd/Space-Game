import { resolveMove as coreResolve, snapToGrid } from './animationCore.mjs';
/**
 * Study-only walk limits for the Full HD start shop (1920x1080 art space).
 * These are hand-placed approximation rectangles for the preview probe,
 * NOT production collision data. They test the FOOT point only.
 */
export interface Rect { x: number; y: number; w: number; h: number }

export const GRID = 3;
export const WALK_SPEED = 210; // px/s in art space
export const ROLL_SPEED = 300;

/** Walkable floor envelope for the foot point. */
export const FLOOR: Rect = { x: 228, y: 588, w: 1464, h: 432 };

/** Rough furniture footprints (study). */
export const OBSTACLES: Rect[] = [
  { x: 228, y: 588, w: 100, h: 170 }, // left console base
  { x: 375, y: 620, w: 270, h: 135 }, // left upper showcase
  { x: 1290, y: 620, w: 270, h: 135 }, // right upper showcase
  { x: 696, y: 588, w: 555, h: 150 }, // central counter front
  { x: 456, y: 837, w: 285, h: 150 }, // lower left showcase
  { x: 1182, y: 837, w: 285, h: 150 }, // lower right showcase
];

export const SPAWN = { x: 960, y: 879 };

export const snap = (v: number): number => snapToGrid(v, GRID);

/** Axis-separated move so the pilot slides along edges. */
export function resolveMove(x: number, y: number, dx: number, dy: number): { x: number; y: number } {
  return coreResolve(x, y, dx, dy, FLOOR, OBSTACLES);
}
